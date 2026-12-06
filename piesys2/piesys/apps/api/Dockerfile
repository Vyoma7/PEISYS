FROM golang:1.23 AS b
WORKDIR /src
COPY . .
RUN go mod tidy && CGO_ENABLED=0 go build -o /api .
FROM gcr.io/distroless/static
COPY --from=b /api /api
CMD ["/api"]
