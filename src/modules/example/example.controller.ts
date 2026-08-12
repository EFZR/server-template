import { Response } from "express";
import { FieldPath } from "firebase-admin/firestore";

import { firestore } from "../../lib/firebase.service";
import { ConflictError, NotFoundError } from "../../errors/custom.errors";
import { sendTemplateEmail } from "../../lib/email.service";
import { welcomeEmail } from "../../email/templates/base.template";
import {
  TypedRequest,
  TypedRequestBodyParams,
  TypedRequestParams,
  TypedRequestQuery,
} from "../../types";
import {
  ItemBody,
  ItemBulk,
  ItemListQuery,
  ItemPatch,
  ItemReplace,
  ItemSkuParam,
  NotifyBody,
} from "./example.schema";
import {
  itemDocRef,
  itemsCollection,
  toApiShape,
  toFirestoreCreate,
  toFirestoreUpdate,
} from "./example.utils";

export class ExampleController {
  // POST /examples
  static async createItem(req: TypedRequest<ItemBody>, res: Response) {
    const ref = itemDocRef(req.body.sku);

    const snapshot = await ref.get();
    if (snapshot.exists) {
      throw new ConflictError({
        message: `Ya existe un item con sku ${req.body.sku}.`,
        context: { sku: req.body.sku },
      });
    }

    const doc = toFirestoreCreate(req.body, req.client);
    await ref.set(doc);

    res.status(201).send({ message: "Item creado correctamente.", payload: toApiShape(doc) });
  }

  // GET /examples
  static async listItems(req: TypedRequestQuery<ItemListQuery>, res: Response) {
    const { category, active, limit, cursor } = req.query;

    let query: FirebaseFirestore.Query = itemsCollection();
    if (category !== undefined) query = query.where("category", "==", category);
    if (active !== undefined) query = query.where("active", "==", active);

    query = query.orderBy(FieldPath.documentId()).limit(limit + 1);
    if (cursor) query = query.startAfter(cursor);

    const docs = (await query.get()).docs;
    const hasMore = docs.length > limit;
    const pageDocs = hasMore ? docs.slice(0, limit) : docs;

    res.send({
      message: "Items obtenidos correctamente.",
      payload: {
        items: pageDocs.map((d) => toApiShape(d.data())),
        nextCursor: hasMore ? pageDocs[pageDocs.length - 1].id : null,
        count: pageDocs.length,
      },
    });
  }

  // GET /examples/:sku
  static async getItem(req: TypedRequestParams<ItemSkuParam>, res: Response) {
    const snapshot = await itemDocRef(req.params.sku).get();
    if (!snapshot.exists) {
      throw new NotFoundError({ message: `No existe un item con sku ${req.params.sku}.` });
    }
    res.send({
      message: "Item obtenido correctamente.",
      payload: toApiShape(snapshot.data() as FirebaseFirestore.DocumentData),
    });
  }

  // PUT /examples/:sku — reemplazo total (conserva la auditoría de creación).
  static async replaceItem(req: TypedRequestBodyParams<ItemReplace, ItemSkuParam>, res: Response) {
    const ref = itemDocRef(req.params.sku);
    const snapshot = await ref.get();
    if (!snapshot.exists) {
      throw new NotFoundError({ message: `No existe un item con sku ${req.params.sku}.` });
    }

    const existing = snapshot.data() as FirebaseFirestore.DocumentData;
    const full = toFirestoreCreate({ ...req.body, sku: req.params.sku }, req.client);
    full.createdAt = existing.createdAt;
    full.createdBy = existing.createdBy;
    await ref.set(full);

    res.send({ message: "Item reemplazado correctamente.", payload: toApiShape(full) });
  }

  // PATCH /examples/:sku — actualización parcial.
  static async patchItem(req: TypedRequestBodyParams<ItemPatch, ItemSkuParam>, res: Response) {
    const ref = itemDocRef(req.params.sku);
    const snapshot = await ref.get();
    if (!snapshot.exists) {
      throw new NotFoundError({ message: `No existe un item con sku ${req.params.sku}.` });
    }

    await ref.update(toFirestoreUpdate(req.body, req.client));
    const updated = await ref.get();
    res.send({
      message: "Item actualizado correctamente.",
      payload: toApiShape(updated.data() as FirebaseFirestore.DocumentData),
    });
  }

  // DELETE /examples/:sku
  static async deleteItem(req: TypedRequestParams<ItemSkuParam>, res: Response) {
    const ref = itemDocRef(req.params.sku);
    const snapshot = await ref.get();
    if (!snapshot.exists) {
      throw new NotFoundError({ message: `No existe un item con sku ${req.params.sku}.` });
    }
    await ref.delete();
    res.send({ message: "Item eliminado correctamente.", payload: { sku: req.params.sku } });
  }

  // POST /examples/bulk — upsert masivo (merge conserva createdAt previo).
  static async bulkUpsertItems(req: TypedRequest<ItemBulk>, res: Response) {
    const { items } = req.body;
    const batch = firestore.batch();
    for (const item of items) {
      batch.set(itemDocRef(item.sku), toFirestoreCreate(item, req.client), { merge: true });
    }
    await batch.commit();
    res.status(201).send({
      message: "Items procesados correctamente.",
      payload: { upserted: items.length },
    });
  }

  // POST /examples/:sku/notify — demuestra el envío de correo (email.service).
  static async notifyItem(req: TypedRequestBodyParams<NotifyBody, ItemSkuParam>, res: Response) {
    const snapshot = await itemDocRef(req.params.sku).get();
    if (!snapshot.exists) {
      throw new NotFoundError({ message: `No existe un item con sku ${req.params.sku}.` });
    }

    // Ejemplo: reutiliza la plantilla de bienvenida. Cámbiala por la tuya.
    await sendTemplateEmail(req.body.to, welcomeEmail({ name: req.params.sku }));

    res.send({ message: "Notificación enviada.", payload: { to: req.body.to } });
  }
}
