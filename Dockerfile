# syntax=docker/dockerfile:1.7

# ---- Frontend build ----
FROM node:22-alpine AS web
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN mkdir -p /src/backend/src/main/resources && npm run build

# ---- Backend build (includes the built SPA) ----
FROM maven:3.9-eclipse-temurin-25 AS api
WORKDIR /src
COPY backend/pom.xml backend/pom.xml
RUN mvn -q -f backend/pom.xml -DskipTests dependency:go-offline
COPY backend/ backend/
COPY --from=web /src/backend/src/main/resources/static backend/src/main/resources/static
RUN mvn -q -f backend/pom.xml -DskipTests package

# ---- Runtime ----
FROM eclipse-temurin:25-jre
RUN groupadd --system app && useradd --system --gid app app
WORKDIR /app
COPY --from=api /src/backend/target/*.jar app.jar
USER app
EXPOSE 18080
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
