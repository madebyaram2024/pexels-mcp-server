FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
COPY tsconfig.json ./

RUN npm install

COPY src ./src

RUN npm run build

# Remove devDependencies to keep image small (optional but good practice)
# RUN npm prune --production

CMD ["npm", "start"]
