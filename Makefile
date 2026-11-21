.PHONY: help up down logs migrate test build shell db-shell redis-shell

help:
	@echo "Black Ship — Intra-City Ride-Sharing Platform Commands:"
	@echo "  make up          - Start all docker containers in background"
	@echo "  make down        - Stop all docker containers"
	@echo "  make logs        - Follow docker logs"
	@echo "  make test        - Run backend test suite"
	@echo "  make build       - Rebuild docker images"
	@echo "  make shell       - Open bash shell in backend container"
	@echo "  make db-shell    - Open PostgreSQL interactive shell"
	@echo "  make redis-shell - Open Redis interactive CLI"

up:
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs -f

test:
	docker compose exec backend pytest -v

build:
	docker compose build --no-cache

shell:
	docker compose exec backend bash

db-shell:
	docker compose exec postgres psql -U blackship blackship_db

redis-shell:
	docker compose exec redis redis-cli
