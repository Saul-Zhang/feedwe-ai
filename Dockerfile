FROM node:20-alpine
WORKDIR /app
COPY packages/feedwe-mcp-server ./packages/feedwe-mcp-server
ENTRYPOINT ["node", "/app/packages/feedwe-mcp-server/bin/feedwe-mcp-server.mjs"]
