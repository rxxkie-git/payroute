#!/bin/bash
# Start redis
service redis-server start

# Start postgresql
service postgresql start

# Wait for postgres to be ready
until sudo -u postgres psql -c '\q'; do
  echo "Waiting for PostgreSQL..."
  sleep 1
done

# Create user and database
sudo -u postgres psql -c "CREATE USER payroute WITH PASSWORD 'payroute_password';"
sudo -u postgres psql -c "ALTER USER payroute CREATEDB;"
sudo -u postgres psql -c "CREATE DATABASE payroute OWNER payroute;"

echo "Setup complete."
