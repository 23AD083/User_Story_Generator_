FROM node:18-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 5173

# Run vite dev server exposing host
CMD ["npm", "run", "dev", "--", "--host"]
