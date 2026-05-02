## nOperate Restaurant Portal – Dev Setup

### Stack
- Client: React 19 + Vite + React Router + TanStack Query + TailwindCSS 4
- Server: Node.js + Express 5 + MongoDB (Mongoose)

### Prerequisites
- Node.js 20+
- Local MongoDB instance (or MongoDB Atlas connection string)

### 1. Install dependencies
```bash
cd server
npm install

cd ../client
npm install
```

### 2. Environment variables

Create `server/.env`:
```env
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/noperate_restaurant
JWT_SECRET=change-me
JWT_EXPIRES_IN=7d
```

Optional `client/.env`:
```env
VITE_API_BASE_URL=http://localhost:4000/api
```

### 3. Run the apps

Server:
```bash
cd server
npm run dev
```

Client:
```bash
cd client
npm run dev
```

### 4. Bootstrap first restaurant + owner account
Use Postman or curl:
```http
POST http://localhost:4000/api/auth/bootstrap-restaurant
Content-Type: application/json

{
  "restaurantName": "Bole Atlas Restaurant",
  "restaurantCode": "BOLE-ATLAS",
  "ownerName": "Owner Name",
  "ownerUsername": "owner.bole",
  "password": "Secret123!"
}
```

Then log in on the client at `http://localhost:5173/login` using:
- Restaurant Code: `BOLE-ATLAS`
- Username: `owner.bole`
- Password: `Secret123!`

### 5. Run unit tests

The client and server use Node.js' built-in test runner, so no additional test framework is required.

```bash
cd client
npm test

cd ../server
npm test
```

### Continuous integration

GitHub Actions runs the client and server unit suites for every push and pull request. The jobs use Node.js 20 and locked dependency installs for reproducible results.
