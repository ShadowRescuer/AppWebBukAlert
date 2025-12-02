#!/usr/bin/env node

/**
 * BukAlert Admin Dashboard Deployment Script
 * This script helps configure and deploy the admin dashboard to Vercel
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 BukAlert Admin Dashboard Deployment Script');
console.log('==============================================\n');

// Check if Vercel CLI is installed
try {
  execSync('vercel --version', { stdio: 'pipe' });
  console.log('✅ Vercel CLI is installed');
} catch (error) {
  console.log('❌ Vercel CLI is not installed. Installing...');
  try {
    execSync('npm install -g vercel', { stdio: 'inherit' });
    console.log('✅ Vercel CLI installed successfully');
  } catch (installError) {
    console.error('❌ Failed to install Vercel CLI. Please install manually: npm install -g vercel');
    process.exit(1);
  }
}

// Check if .env file exists
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  console.log('⚠️  No .env file found. Creating from template...');

  const envExamplePath = path.join(__dirname, 'env.example');
  if (fs.existsSync(envExamplePath)) {
    fs.copyFileSync(envExamplePath, envPath);
    console.log('✅ Created .env file from template');
    console.log('⚠️  Please update the .env file with your actual configuration values');
  } else {
    console.error('❌ No env.example file found. Please create environment configuration manually.');
  }
} else {
  console.log('✅ .env file exists');
}

// Check if vercel.json exists
const vercelConfigPath = path.join(__dirname, 'vercel.json');
if (!fs.existsSync(vercelConfigPath)) {
  console.log('❌ vercel.json not found. Please ensure deployment configuration exists.');
  process.exit(1);
} else {
  console.log('✅ vercel.json exists');
}

// Install dependencies
console.log('\n📦 Installing dependencies...');
try {
  execSync('npm install', { stdio: 'inherit' });
  console.log('✅ Dependencies installed');
} catch (error) {
  console.error('❌ Failed to install dependencies');
  process.exit(1);
}

// Build the application
console.log('\n🔨 Building application...');
try {
  execSync('npm run build', { stdio: 'inherit' });
  console.log('✅ Application built successfully');
} catch (error) {
  console.error('❌ Build failed');
  process.exit(1);
}

// Deployment options
console.log('\n🚀 Deployment Options:');
console.log('1. Deploy to production');
console.log('2. Deploy to staging/preview');
console.log('3. Configure environment variables');
console.log('4. Exit');

const readline = require('readline');
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('\nChoose an option (1-4): ', (answer) => {
  switch (answer) {
    case '1':
      console.log('\n🚀 Deploying to production...');
      try {
        execSync('vercel --prod', { stdio: 'inherit' });
        console.log('✅ Successfully deployed to production!');
        console.log('\n📋 Next Steps:');
        console.log('1. Update your DNS settings if using a custom domain');
        console.log('2. Configure environment variables in Vercel dashboard if needed');
        console.log('3. Test the deployment');
        console.log('4. Update any external systems with the new URL');
      } catch (error) {
        console.error('❌ Deployment failed');
      }
      break;

    case '2':
      console.log('\n🚀 Deploying to staging...');
      try {
        execSync('vercel', { stdio: 'inherit' });
        console.log('✅ Successfully deployed to staging!');
        console.log('\n📋 Next Steps:');
        console.log('1. Test the staging deployment');
        console.log('2. Promote to production when ready');
      } catch (error) {
        console.error('❌ Deployment failed');
      }
      break;

    case '3':
      console.log('\n🔧 Environment Variables Configuration:');
      console.log('Please set the following environment variables in your Vercel dashboard:');
      console.log('');
      console.log('REACT_APP_SUPABASE_URL=your_supabase_project_url');
      console.log('REACT_APP_SUPABASE_ANON_KEY=your_supabase_anon_key');
      console.log('REACT_APP_FIREBASE_API_KEY=your_firebase_api_key');
      console.log('REACT_APP_FIREBASE_AUTH_DOMAIN=bukalert.firebaseapp.com');
      console.log('REACT_APP_FIREBASE_PROJECT_ID=bukalert');
      console.log('REACT_APP_FIREBASE_STORAGE_BUCKET=bukalert.appspot.com');
      console.log('REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id');
      console.log('REACT_APP_FIREBASE_APP_ID=your_app_id');
      console.log('REACT_APP_FIREBASE_VAPID_KEY=your_vapid_key');
      console.log('');
      console.log('You can set these in: Vercel Dashboard → Project → Settings → Environment Variables');
      break;

    case '4':
    default:
      console.log('\n👋 Exiting deployment script');
      break;
  }

  rl.close();
});

rl.on('close', () => {
  console.log('\n🎉 Deployment script completed!');
  console.log('\n📖 For more information, see DEPLOYMENT.md');
  process.exit(0);
});
