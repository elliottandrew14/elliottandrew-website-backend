# Elliott Andrew Backend API

Node.js/Express API for the creative archive website.

---

## Setup

### 1. Install Dependencies

```bash
cd /Volumes/2025/SynologyDrive/Operating/elliottandrew-website/backend
npm install
```

### 2. Configure MongoDB

Follow: `../docs/MONGODB_SETUP.md` to create your MongoDB Atlas cluster.

### 3. Create .env File

```bash
cp .env.example .env
```

Edit `.env` and add your MongoDB connection string:
```
MONGODB_URI=mongodb+srv://your-username:your-password@cluster0.xxxxx.mongodb.net/portfolio?retryWrites=true&w=majority
PORT=5000
```

### 4. Start Server

**Development (auto-reload):**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Server will start on `http://localhost:5000`

---

## API Endpoints

### Health Check
```
GET /api/health
```
Returns server status.

### Get All Published Creations
```
GET /api/creations
Query params:
  - limit: Number of results (default: 25)
  - page: Page number (default: 1)
  - sort: Sort field (default: -year for newest first)

Example: /api/creations?limit=10&page=1&sort=-year
```

### Get Single Creation
```
GET /api/creations/:id

Example: /api/creations/E-00042
```

### Filter Creations
```
GET /api/creations/filter
Query params:
  - year: Filter by year(s), comma-separated (e.g., 2024,2025)
  - medium: Filter by medium(s), comma-separated (e.g., video,photography)
  - tags: Filter by tag(s), comma-separated (e.g., walking,attention)
  - type: Filter by type(s), comma-separated (e.g., object,arrangement)
  - location: Search in location fields (partial match)
  - limit: Number of results
  - page: Page number
  - sort: Sort field

Example: /api/creations/filter?year=2025&medium=video&tags=walking
```

### Search Creations
```
GET /api/creations/search
Query params:
  - q: Search query (required)
  - limit: Number of results
  - page: Page number

Example: /api/creations/search?q=untitled
```

### Get Connected Works
```
GET /api/creations/connections/:id

Example: /api/creations/connections/E-00042
Returns both outgoing connections (works this one references) and incoming connections (works that reference this one).
```

### Get Statistics
```
GET /api/stats

Returns:
- Total published creations
- Count by year
- Count by medium
- Count by type
- Top 20 tags
```

---

## Testing API

Use curl, Postman, or your browser:

```bash
# Health check
curl http://localhost:5000/api/health

# Get all creations
curl http://localhost:5000/api/creations

# Get specific creation
curl http://localhost:5000/api/creations/E-00042

# Filter by year
curl "http://localhost:5000/api/creations/filter?year=2025"

# Search
curl "http://localhost:5000/api/creations/search?q=video"

# Get stats
curl http://localhost:5000/api/stats
```

---

## Data Structure

See `models/Creation.js` for complete schema.

**Key fields:**
- `entity_id` - E-##### identifier (unique)
- `title` - Creation title
- `year` - Year created
- `medium` - Medium (video, photography, etc.)
- `type` - Type (object, arrangement, etc.)
- `tags` - Array of tags
- `published` - Boolean (only published=true shown in API)
- `images` - Array of image paths
- `video` - Video file path
- `outgoing_connections` - Array of connected E-##### IDs
- `description` - Text description

---

## Deployment

### Local (Development)
Already set up! Just run `npm run dev`

### Production (Vercel)
1. Push code to GitHub
2. Connect to Vercel
3. Add environment variables (MONGODB_URI)
4. Deploy

### Production (AWS/Your Server)
1. Install Node.js on server
2. Copy backend folder to server
3. Create .env file with MongoDB URI
4. Install dependencies: `npm install --production`
5. Start with PM2: `pm2 start server.js --name elliottandrew-api`
6. Configure nginx reverse proxy (optional)

---

## Troubleshooting

**"Cannot find module" errors:**
```bash
rm -rf node_modules package-lock.json
npm install
```

**MongoDB connection fails:**
- Check `.env` file has correct connection string
- Check password has no `<` or `>` symbols
- Check MongoDB Atlas IP whitelist (0.0.0.0/0 for development)
- Check network connection

**Port already in use:**
Change `PORT=5000` in `.env` to another port (e.g., `PORT=3001`)

**API returns empty results:**
- Check data is in MongoDB (use MongoDB Atlas dashboard)
- Check creations have `published: true`
- Run `website-sync` tool to upload data

---

## File Structure

```
backend/
├── server.js              # Main entry point
├── package.json           # Dependencies
├── .env                   # Environment variables (create from .env.example)
├── config/
│   └── db.js              # MongoDB connection
├── models/
│   └── Creation.js        # Data model/schema
├── routes/
│   └── creations.js       # API endpoints
└── middleware/
    └── error.js           # Error handling
```

---

**Backend complete! Next: Build sync tool to populate database.**
