# BukAlert Admin Dashboard - Vercel Deployment

This guide covers deploying the BukAlert Admin Dashboard to Vercel.

## Quick Start

### Prerequisites
- Vercel account ([vercel.com](https://vercel.com))
- Node.js 16+
- Git repository

### One-Click Deployment

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-repo/bukalert-admin)

### Manual Deployment

1. **Clone and setup:**
```bash
cd admin-dashboard
npm install
cp env.example .env
# Edit .env with your configuration
```

2. **Deploy:**
```bash
npm run deploy
```

3. **Configure environment variables in Vercel dashboard.**

## Environment Variables

Set these in Vercel Project Settings → Environment Variables:

### Required
```bash
REACT_APP_SUPABASE_URL=https://your-project.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-anon-key
```

### Optional (for push notifications)
```bash
REACT_APP_FIREBASE_API_KEY=your-firebase-api-key
REACT_APP_FIREBASE_VAPID_KEY=your-vapid-key
```

## Custom Domain

1. Add domain in Vercel: `vercel domains add admin.bukalert.ph`
2. Configure DNS: CNAME → `cname.vercel-dns.com`

## Build Configuration

The `vercel.json` handles:
- SPA routing for React Router
- Security headers (XSS, frame options)
- Static asset caching
- Build optimization

## Troubleshooting

### Build Issues
```bash
# Check build logs
vercel logs

# Local build test
npm run build
```

### Environment Variables
- Ensure all required variables are set
- Check variable names match exactly
- Redeploy after changing variables

### Domain Issues
- DNS propagation can take 24-48 hours
- Check DNS configuration with `dig admin.bukalert.ph`

## Performance

Vercel automatically provides:
- Global CDN
- Automatic SSL
- Image optimization
- Edge functions for API routes

## Monitoring

Access Vercel Analytics dashboard for:
- Page views and performance
- Error tracking
- User analytics

---

For full deployment guide, see `../DEPLOYMENT_GUIDE.md`
