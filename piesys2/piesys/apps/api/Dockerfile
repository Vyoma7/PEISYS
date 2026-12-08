FROM golang:1.26 AS builder
WORKDIR /src
COPY . .
RUN go mod tidy && CGO_ENABLED=0 go build -o /api .

FROM gcr.io/distroless/static:latest
COPY --from=builder /api /api
CMD ["/api"]