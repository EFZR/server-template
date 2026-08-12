import { getFirestore } from "firebase-admin/firestore";
import { applicationDefault, getApps, getApp, initializeApp } from "firebase-admin/app";

import { ENV_VARS } from "../config/env.config";

// Application Default Credentials (ADC) en todos los entornos:
// - Local: `gcloud auth application-default login` (sin service-account.json).
// - Cloud Run: metadata service de la service account del servicio.
// projectId explícito (GOOGLE_PROJECT) porque ADC con credenciales de usuario no
// trae proyecto asociado; sin esto no resolvería a qué Firestore apuntar.
const firebaseApp =
  getApps().length > 0
    ? getApp()
    : initializeApp({
        credential: applicationDefault(),
        projectId: ENV_VARS.GOOGLE_PROJECT,
      });

export const firestore = getFirestore(firebaseApp);
