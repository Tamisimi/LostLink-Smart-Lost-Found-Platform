# LostLink — Zero-Cost Production Deployment Guide (CV Portfolio Edition)

Thay vì thuê VPS (4 vCPU / 8GB RAM) và mua tên miền riêng, LostLink được tối ưu kiến trúc để triển khai **100% miễn phí** trên các nền tảng Cloud PaaS hiện đại, vẫn đảm bảo có **Live Demo URL công khai**, HTTPS tự động, CI/CD từ GitHub và giữ nguyên giá trị kỹ thuật trên CV.

## 1. Kiến trúc Cloud Miễn Phí

| Thành phần | TDD Gốc (VPS) | Phương án Tối ưu Miễn Phí | Lý do & Giới hạn Free Tier |
| :--- | :--- | :--- | :--- |
| **Frontend** (React + Vite) | Nginx trên VPS | **Vercel** hoặc **Cloudflare Pages** | Deploy tự động từ GitHub, CDN toàn cầu, HTTPS miễn phí (`*.vercel.app`). |
| **Backend** (Spring Boot 3) | Docker trên VPS | **Render** (Free Web Service) hoặc **Koyeb** | Chạy trực tiếp `backend/Dockerfile`, tự động cấp HTTPS (`*.onrender.com`). Lưu ý: ngủ đông sau 15 phút không có traffic (cold start ~30-45s). |
| **Database** (PostgreSQL + PostGIS + pgvector) | Custom Docker Container | **Supabase** (Free Plan) | Miễn phí 500MB, **hỗ trợ sẵn cả PostGIS và pgvector** trên cùng một DB instance. |
| **Cache & Rate Limit** | Redis Container | **Upstash Redis** (Free Plan) | Serverless Redis, hỗ trợ TLS, 10.000 commands/ngày miễn phí. |
| **Message Queue / Async** | RabbitMQ Container | **Transactional Outbox Poller** (PostgreSQL) | Giữ nguyên Outbox Pattern trong DB; ở chế độ `prod` dùng Scheduled Poller + Spring `@Async` thay cho RabbitMQ broker để tiết kiệm RAM. Vẫn hỗ trợ RabbitMQ ở local (`--profile messaging`). |
| **AI Service** (FastAPI + Embeddings) | Python Container (4GB+ RAM) | **Hugging Face Spaces** (Docker SDK - 16GB RAM Free) hoặc **HF Inference API Mode** | HF Spaces cung cấp **16GB RAM & 2 vCPU miễn phí**, đủ chạy `multilingual-e5-small` và `OpenCLIP`. Ngoài ra code hỗ trợ `AI_PROVIDER_MODE=hf_api` để gọi API không tốn RAM. |
| **Image Storage** | Cloudinary | **Cloudinary** (Free Plan) | 25GB lưu trữ/băng thông miễn phí mỗi tháng, có SDK Java & tối ưu ảnh tự động. |

## 2. Cấu hình Supabase (PostGIS + pgvector)

1. Tạo project mới trên [supabase.com](https://supabase.com).
2. Vào **SQL Editor**, chạy lệnh sau trước khi Backend chạy Flyway:
   ```sql
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
   CREATE EXTENSION IF NOT EXISTS "postgis";
   CREATE EXTENSION IF NOT EXISTS "vector";
   ```
3. Lấy Connection String (Session Pooler hoặc Direct Connection port 5432) dán vào `DATABASE_URL` trên Render.

## 3. Lưu ý giữ Demo luôn mượt khi gửi CV cho nhà tuyển dụng

- **Cold Start:** Render Free Tier sleep sau 15 phút. Có thể dùng dịch vụ ping miễn phí (như UptimeRobot hoặc cron-job.org) ping `/actuator/health` mỗi 10-14 phút trong giờ hành chính, hoặc ghi chú nhẹ trong README.
- **Fallback AI:** Backend được thiết kế theo cơ chế **Graceful Degradation** — nếu `ai-service` đang sleep hoặc timeout, hệ thống tự động fallback sang Rule-based + PostgreSQL Full-text/Geo matching để luồng đăng tin và tìm kiếm không bao giờ bị lỗi.
