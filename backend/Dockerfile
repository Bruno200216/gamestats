# ---------- Build stage ----------
    FROM golang:1.22-alpine AS builder

    WORKDIR /app
    
    RUN apk add --no-cache ca-certificates
    
    COPY go.mod go.sum ./
    RUN go mod download
    
    COPY . .
    
    # CGO off: compatible con sqlite "pure go"
    RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o server ./cmd/server
    
    # ---------- Run stage ----------
    FROM alpine:3.19
    
    WORKDIR /app
    
    RUN apk add --no-cache ca-certificates && update-ca-certificates
    RUN mkdir -p /data
    
    COPY --from=builder /app/server ./server
    
    EXPOSE 8080
    
    # PORT se define en docker-compose; tu main.go debería leerlo
    CMD ["./server"]