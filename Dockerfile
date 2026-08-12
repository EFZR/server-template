# -------- STAGE 1: BUILD --------
FROM node:24-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./

# Install ALL dependencies (including devDeps) to compile & build
RUN npm install

# Copy the full project and build TypeScript → dist/
COPY . .
RUN npm run build

# Drop devDependencies for a lean runtime image
RUN npm prune --omit=dev

# -------- STAGE 2: RUN --------
FROM node:24-alpine

WORKDIR /usr/src/app

# Remove the bundled npm CLI: unused at runtime (we run `node` directly) and a
# needless source of CVEs.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/package*.json ./
COPY --from=builder /usr/src/app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/index.js"]
