FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN --mount=type=secret,id=ca,target=/run/secrets/ca PIP_CERT=$(if test -f /run/secrets/ca; then echo /run/secrets/ca; else echo /etc/ssl/certs/ca-certificates.crt; fi) pip install --no-cache-dir -r requirements.txt
COPY main.py .
COPY web web
RUN chmod -R a+rX /app
USER 10001
EXPOSE 3000
CMD ["sh","-c","exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-3000}"]
