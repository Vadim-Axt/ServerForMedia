FROM node:20-alpine

WORKDIR /app

# Копируем и устанавливаем зависимости
COPY package*.json ./
RUN npm ci --only=production

# Копируем исходный код
COPY . .

EXPOSE 5000

CMD ["node", "server.js"]