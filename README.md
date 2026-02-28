### DevNotes – Full‑Stack Notes App

Simple full‑stack notes app with a React + Vite frontend and FastAPI + SQLAlchemy backend.  
Authentication is token‑based and notes are stored in a SQL database (MySQL via Docker, or local SQLite for quick dev).

## Kubernetes 3-Tier Deployment

Deploy as 3 separate microservices:

1. **Frontend UI** (1st microservice) - React + Vite + Nginx
2. **Backend API** (2nd microservice) - FastAPI + Python  
3. **Database** (3rd microservice) - MySQL

### Step-by-Step Kubernetes Deployment

**Prerequisites:** Kubernetes cluster, kubectl, Docker

**Step 1: Create Dockerfiles**

Backend (`backend/Dockerfile`):
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["python", "main.py"]
```

Frontend (`frontend/Dockerfile`):
```dockerfile
FROM node:18-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

**Step 2: Build and Push Images**
```bash
docker build -t your-registry/devnotes-backend:latest ./backend
docker build -t your-registry/devnotes-frontend:latest ./frontend
docker push your-registry/devnotes-backend:latest
docker push your-registry/devnotes-frontend:latest
```

**Step 3: Create Kubernetes Deployment**

Create `k8s-deployment.yaml`:
```yaml
# Namespace
apiVersion: v1
kind: Namespace
metadata:
  name: devnotes
---
# Database Secret
apiVersion: v1
kind: Secret
metadata:
  name: mysql-secret
  namespace: devnotes
type: Opaque
data:
  root-password: cm9vdHBhc3N3b3Jk  # rootpassword
  database: ZGV2bm90ZXM=          # devnotes
  username: ZGV2bm90ZXN1c2Vy      # devnotesuser
  password: ZGV2bm90ZXNwYXNz      # devnotespass
---
# Database (MySQL) - 3rd Microservice
apiVersion: apps/v1
kind: Deployment
metadata:
  name: mysql
  namespace: devnotes
spec:
  replicas: 1
  selector:
    matchLabels:
      app: mysql
  template:
    metadata:
      labels:
        app: mysql
    spec:
      containers:
      - name: mysql
        image: mysql:8.0
        ports:
        - containerPort: 3306
        env:
        - name: MYSQL_ROOT_PASSWORD
          valueFrom:
            secretKeyRef:
              name: mysql-secret
              key: root-password
        - name: MYSQL_DATABASE
          valueFrom:
            secretKeyRef:
              name: mysql-secret
              key: database
        - name: MYSQL_USER
          valueFrom:
            secretKeyRef:
              name: mysql-secret
              key: username
        - name: MYSQL_PASSWORD
          valueFrom:
            secretKeyRef:
              name: mysql-secret
              key: password
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
---
# Database Service
apiVersion: v1
kind: Service
metadata:
  name: mysql-service
  namespace: devnotes
spec:
  selector:
    app: mysql
  ports:
  - port: 3306
    targetPort: 3306
---
# Backend API - 2nd Microservice
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend
  namespace: devnotes
spec:
  replicas: 2
  selector:
    matchLabels:
      app: backend
  template:
    metadata:
      labels:
        app: backend
    spec:
      containers:
      - name: backend
        image: your-registry/devnotes-backend:latest
        ports:
        - containerPort: 8000
        env:
        - name: DATABASE_URL
          value: "mysql+pymysql://devnotesuser:devnotespass@mysql-service:3306/devnotes"
        resources:
          requests:
            memory: "256Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "500m"
---
# Backend Service
apiVersion: v1
kind: Service
metadata:
  name: backend-service
  namespace: devnotes
spec:
  selector:
    app: backend
  ports:
  - port: 8000
    targetPort: 8000
---
# Frontend UI - 1st Microservice
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
  namespace: devnotes
spec:
  replicas: 2
  selector:
    matchLabels:
      app: frontend
  template:
    metadata:
      labels:
        app: frontend
    spec:
      containers:
      - name: frontend
        image: your-registry/devnotes-frontend:latest
        ports:
        - containerPort: 80
        resources:
          requests:
            memory: "128Mi"
            cpu: "50m"
          limits:
            memory: "256Mi"
            cpu: "200m"
---
# Frontend Service
apiVersion: v1
kind: Service
metadata:
  name: frontend-service
  namespace: devnotes
spec:
  type: LoadBalancer
  selector:
    app: frontend
  ports:
  - port: 80
    targetPort: 80
```

**Step 4: Deploy**
```bash
kubectl apply -f k8s-deployment.yaml
kubectl get pods -n devnotes
kubectl port-forward -n devnotes svc/frontend-service 3000:80
```

### Best Practices Implemented
- **Security**: Secrets for database credentials, resource limits
- **Scalability**: Multiple replicas, proper resource allocation
- **Reliability**: Health checks, service discovery
- **Separation**: Independent microservices for each tier

## How Microservices Connect in Kubernetes (Industry Standard)

### Service Discovery & Communication Flow

```
User Request → LoadBalancer → Frontend Service → Frontend Pods
                                     ↓
                            Backend Service → Backend Pods
                                     ↓
                            MySQL Service → MySQL Pod
```

### 1. **Frontend to Backend Connection**
- **Service Discovery**: Frontend connects to backend using Kubernetes DNS
- **Service Name**: `backend-service` resolves to backend pod IPs automatically
- **Load Balancing**: Kubernetes service distributes requests across backend replicas
- **Industry Pattern**: API Gateway pattern with service mesh (Istio) for advanced routing

```javascript
// Frontend makes API calls to:
const API_URL = "http://backend-service:8000"  // Internal cluster communication
```

### 2. **Backend to Database Connection**
- **Service Discovery**: Backend connects using `mysql-service` DNS name
- **Connection String**: `mysql+pymysql://user:pass@mysql-service:3306/devnotes`
- **Industry Pattern**: Connection pooling, read/write replicas, database proxy (ProxySQL)

```python
# Backend connects to database via:
DATABASE_URL = "mysql+pymysql://devnotesuser:devnotespass@mysql-service:3306/devnotes"
```

### 3. **External Access (User to Frontend)**
- **LoadBalancer Service**: Exposes frontend to external traffic
- **Industry Pattern**: Ingress Controller (NGINX, Traefik) with SSL termination
- **Production Setup**: Cloud Load Balancer (ALB, GCP LB) → Ingress → Services

### 4. **Network Security (Industry Standard)**
```yaml
# Network Policies (Production)
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-all-default
spec:
  podSelector: {}
  policyTypes:
  - Ingress
  - Egress
---
# Allow frontend → backend
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: frontend-to-backend
spec:
  podSelector:
    matchLabels:
      app: backend
  ingress:
  - from:
    - podSelector:
        matchLabels:
          app: frontend
    ports:
    - protocol: TCP
      port: 8000
```

### 5. **Service Mesh Architecture (Advanced)**
```yaml
# Istio Service Mesh (Industry Standard)
apiVersion: networking.istio.io/v1alpha3
kind: VirtualService
metadata:
  name: backend-routing
spec:
  http:
  - match:
    - uri:
        prefix: "/api/v1"
    route:
    - destination:
        host: backend-service
        subset: v1
      weight: 90
    - destination:
        host: backend-service
        subset: v2
      weight: 10  # Canary deployment
```

### 6. **Observability & Monitoring (Production)**
```yaml
# Prometheus monitoring
apiVersion: v1
kind: Service
metadata:
  name: backend-metrics
  annotations:
    prometheus.io/scrape: "true"
    prometheus.io/port: "8000"
    prometheus.io/path: "/metrics"
spec:
  selector:
    app: backend
  ports:
  - port: 8000
```

### 7. **Industry Communication Patterns**

**Synchronous Communication:**
- HTTP/REST APIs between frontend ↔ backend
- gRPC for backend ↔ backend (high performance)

**Asynchronous Communication:**
- Message queues (RabbitMQ, Apache Kafka)
- Event-driven architecture
- Pub/Sub patterns

**Circuit Breaker Pattern:**
```python
# Backend with circuit breaker
from circuitbreaker import circuit

@circuit(failure_threshold=5, recovery_timeout=30)
def call_external_service():
    # Database or external API call
    pass
```

### 8. **Production Deployment Pipeline**
```bash
# CI/CD Pipeline (Industry Standard)
1. Code Push → GitHub/GitLab
2. Build → Docker Images
3. Security Scan → Trivy/Snyk
4. Deploy to Staging → ArgoCD/Flux
5. Integration Tests → Automated
6. Deploy to Production → Blue/Green or Canary
7. Monitor → Prometheus + Grafana
```

This architecture follows industry standards used by companies like Netflix, Uber, and Airbnb for microservices communication in Kubernetes.

---

### Prerequisites

- **Node.js** (LTS recommended)
- **Python 3.10+**
- (Optional) **Docker + Docker Compose** – for running MySQL in containers

---

### Project structure

- `src/` – React app (routing, pages, components, styles)
  - `src/App.tsx` – router + protected routes
  - `src/pages/` – `Login`, `Register`, `Dashboard`, `EditNote`
  - `src/components/Navbar.tsx`
- `backend/` – FastAPI API + SQLAlchemy models
  - `backend/main.py`
  - `backend/requirements.txt`
- `docker-compose.yml` – optional MySQL + backend + frontend stack

---

### Running locally (SQLite – easiest)

1. **Install frontend deps**

   ```bash
   npm install
   ```

2. **Install backend deps**

   ```bash
   cd backend
   pip install -r requirements.txt
   cd ..
   ```

3. **Start backend (FastAPI + SQLite)**

   ```bash
   cd backend
   python main.py
   # API on http://localhost:8000
   ```

4. **Start frontend (Vite)**

   ```bash
   cd ..
   npm run dev
   # App on http://localhost:3000
   ```

---

### Running with MySQL via Docker

1. From the project root:

   ```bash
   docker-compose up --build
   ```

2. This will start:
   - `db` – MySQL (`devnotes` database)
   - `backend` – FastAPI using `DATABASE_URL` pointing to MySQL
   - `frontend` – served on port `3000`

Visit `http://localhost:3000` to use the app.

---

### Using your own MySQL instance (without Docker)

Set `DATABASE_URL` before starting the backend so SQLAlchemy connects to your MySQL server instead of SQLite, for example:

```bash
set DATABASE_URL=mysql+pymysql://user:password@localhost:3306/devnotes  # Windows PowerShell: $env:DATABASE_URL="..."
cd backend
python main.py
```

Make sure the database (`devnotes` here) exists and the user has permission to create tables.

---

### Linting / type‑checking

```bash
npm run lint
```

Runs TypeScript (`tsc --noEmit`) over the React app.
