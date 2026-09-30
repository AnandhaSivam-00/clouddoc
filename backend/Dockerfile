# ---- Build ----
FROM node:20-alpine AS build
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ALL dependencies (including devDependencies)
RUN npm ci

# Copy source files
COPY tsconfig.json ./
COPY src ./src

# Build the TypeScript project
RUN npm run build

# ---- Runtime ----
FROM node:20-alpine
WORKDIR /app

# Set production environment
ENV NODE_ENV=production

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev

# Copy built files from build stage
COPY --from=build /app/dist ./dist

EXPOSE 5000


# FROM node:24-alpine
# WORKDIR /app

# COPY package*.json ./
# RUN npm ci --include=dev

# COPY . .

# EXPOSE 5000

# CMD [ "npm","run","dev" ]