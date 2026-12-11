FROM node:22-alpine
WORKDIR /app
ENV HOST=0.0.0.0 PORT=8080 NODE_ENV=production
COPY rooms.cjs ./
USER node
EXPOSE 8080
CMD ["node","rooms.cjs"]
