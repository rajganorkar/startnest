# Step 1: Build the frontend and backend assets
FROM node:20-slim AS builder

WORKDIR /app

# Copy lockfiles and packages
COPY package.json ./
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/

# Install all dependencies (both dev and prod)
RUN npm install
RUN npm install --prefix backend
RUN npm install --prefix frontend

# Copy all project files
COPY . .

# Build the React frontend production bundle
RUN npm run build --prefix frontend

# Generate Prisma Client for the production environment
RUN ./backend/node_modules/.bin/prisma generate --schema=backend/prisma/schema.prisma

# Build the TypeScript Express backend after Prisma has generated its types
RUN npm run build --prefix backend

# Step 2: Set up the production image
FROM node:20-slim

WORKDIR /app

# Copy packages
COPY package.json ./
COPY backend/package.json ./backend/

# Copy built bundles and required config
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/node_modules ./backend/node_modules
COPY --from=builder /app/backend/prisma ./backend/prisma
COPY --from=builder /app/frontend/dist ./frontend/dist

# Expose port (Cloud Run defaults to 8080)
EXPOSE 8080
ENV PORT=8080
ENV DATABASE_URL="file:./prisma/dev.db"
ENV NODE_ENV=production

# Start command
WORKDIR /app/backend
CMD ["node", "dist/server.js"]
