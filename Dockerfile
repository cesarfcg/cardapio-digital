FROM python:3.14-slim

# Não gera arquivos .pyc e exibe os logs do Python imediatamente
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Diretório base da aplicação
WORKDIR /app

# Copia e instala dependências Python
COPY requirements-prod.txt ./
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements-prod.txt

# Script de inicialização
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Copia código da aplicação
COPY . .

# manage.py e o pacote config ficam dentro de backend/
WORKDIR /app/backend

# Porta do Gunicorn
EXPOSE 8000

ENTRYPOINT ["/entrypoint.sh"]
