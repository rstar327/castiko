# Vercel Deployment Guide for Vite React Project

## Project Setup

Your project is now configured for Vercel deployment with the following setup:

1. ✅ Vercel CLI installed globally: `npm install -g vercel`
2. ✅ `dist` folder created for production build output
3. ✅ Vite configuration already properly set up with `dist` as the output directory
4. ✅ `vercel.json` file created with proper configuration for Vite

## Deploying to Vercel

To complete the deployment process, follow these steps:

1. **Initialize Vercel for your project**:
   ```bash
   vercel
   ```
   
   When prompted:
   - Confirm setup of your project
   - If not already logged in, follow the link provided to log in to Vercel
   - Select your Vercel account or team
   - Configure project settings (or use defaults)
   - Confirm the deployment

2. **For subsequent deployments**:
   ```bash
   vercel --prod
   ```

## Understanding the Configuration

- **Build Command**: `npm run build` - builds your Vite application
- **Output Directory**: `dist` - where your built application will be placed
- **Development Command**: `npm run dev` - for Vercel preview environments
- **Routes Configuration**: Handles SPA routing, ensuring all routes work correctly

## Recommended Additional Setup

1. **Environment Variables**:
   - Add any environment variables in the Vercel dashboard
   - For local development, create a `.env` file (add to `.gitignore`)

2. **Custom Domain**:
   - Configure in the Vercel dashboard under "Domains"

3. **Serverless Functions** (if needed):
   - Create an `api` directory in your project
   - Add serverless functions there (will be automatically detected)

4. **Continuous Deployment**:
   - Already configured if you connected with GitHub
   - Each push to your main branch will trigger a new deployment

## Important Notes

- When testing locally with `vercel dev`, some Vite-specific features might behave differently
- Use `vercel env pull` to sync environment variables from Vercel to your local .env file
- The SPA routing in `vercel.json` ensures client-side routes work correctly 