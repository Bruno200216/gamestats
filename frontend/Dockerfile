# ---------- Build stage ----------
    FROM node:20-alpine AS builder

    WORKDIR /app
    
    COPY package*.json ./
    RUN npm ci
    
    COPY . .
    
    ARG VITE_API_URL=/api
    ENV VITE_API_URL=${VITE_API_URL}
    
    RUN npm run build
    
    # ---------- Run stage ----------
    FROM nginx:alpine
    
    # Nginx config
    COPY nginx.conf /etc/nginx/conf.d/default.conf
    
    # Static build
    COPY --from=builder /app/dist /usr/share/nginx/html
    
    EXPOSE 80