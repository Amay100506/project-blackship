# Contributing to Black Ship

Thank you for your interest in contributing to the Black Ship open-source intra-city ride-sharing platform!

## Development Guidelines

1. **Open-Source Standard**:
   All contributions must use open-source tooling, libraries, and protocols (e.g. OSRM, OpenStreetMap, PostGIS, Redis, FastAPI). Avoid introducing closed-source third-party dependencies.

2. **Branching & Commits**:
   - Create feature branches from `main`: `feature/your-feature-name` or `fix/issue-description`.
   - Follow Conventional Commits: `feat:`, `fix:`, `docs:`, `perf:`, `test:`, `refactor:`.

3. **Running Local Tests**:
   Before submitting code, ensure all backend test suites pass:
   ```bash
   $env:PYTHONPATH="backend"
   python -m pytest backend/tests -v
   ```

4. **Code Quality**:
   - Python code adheres to PEP 8 standards.
   - Type hints are required on all new service functions and route handlers.
   - Ensure new API routes include proper authorization checks and security headers.
