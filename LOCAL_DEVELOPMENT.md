# VYKRONIS — Local Development

## Prerequisites
- Docker Desktop (for full stack)
- Or local runtimes: Java 21 + Maven 3.9, Python 3.12+, Node.js 22+

## Running Individual Layers
- **Frontend**: `cd frontend && npm install && npm run dev` (set `NEXT_PUBLIC_DEMO_MODE=true` for standalone demo exploration)
- **Backend**: `cd backend && mvn spring-boot:run -Dspring-boot.run.profiles=demo`
- **Gateway**: `cd gateway-service && mvn spring-boot:run`
- **AI Engine**: `cd ai-engine && pip install -r requirements.txt && uvicorn app.main:app --reload --port 8000`
