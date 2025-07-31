#!/bin/bash

echo "🚀 Setting up WSL environment for Claude CLI and Node.js..."

# Exit if any command fails
set -e

# Ensure we’re in a Debian/Ubuntu-based WSL shell
if ! command -v apt >/dev/null; then
  echo "❌ This script is intended for Debian/Ubuntu-based WSL environments only."
  exit 1
fi

# Update package list
echo "📦 Updating package list..."
sudo apt update

# Install required base packages
echo "📥 Installing curl, sudo, and other essentials..."
sudo apt install -y curl sudo gnupg ca-certificates

# Install Node.js (v20 LTS)
echo "🟢 Installing Node.js v20..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
echo "✅ Node version:"
node -v
echo "✅ NPM version:"
npm -v

# Install Claude CLI globally
echo "🧠 Installing Claude CLI..."
npm install -g claude-cli

# Optional: Create alias
if ! grep -q "alias claude=" ~/.bashrc; then
  echo "📌 Adding alias to ~/.bashrc..."
  echo "alias claude='npx claude-cli'" >> ~/.bashrc
  source ~/.bashrc
fi

# Done
echo "🎉 Claude CLI setup complete! You can now run 'claude --help'"
