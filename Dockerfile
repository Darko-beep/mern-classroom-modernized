FROM node:20-alpine AS development

WORKDIR /app
RUN corepack enable && corepack prepare yarn@1.22.21 --activate
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile
COPY . .
RUN yarn build
EXPOSE 3000 5173
CMD ["yarn", "dev"]

FROM node:20-alpine AS production

WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable && corepack prepare yarn@1.22.21 --activate
COPY package.json yarn.lock ./
RUN yarn install --production --frozen-lockfile
COPY --from=development /app/dist ./dist
COPY --from=development /app/client/assets/images/default.png ./client/assets/images/default.png
VOLUME ["/app/data/media"]
EXPOSE 3000
CMD ["yarn", "start"]
