# IA e Disparos — como ativar na Vercel

Tudo fica em **Vercel → seu projeto → Settings → Environment Variables**. Depois de adicionar, faça **Redeploy**.

## 1. Banco de dados (obrigatório)
Guarda a lista de clientes, a senha do painel e os avisos.
Vercel → **Storage → Create Database → Upstash (Redis)** → conectar ao projeto.
As variáveis `KV_REST_API_URL` e `KV_REST_API_TOKEN` são criadas sozinhas.

## 2. IA (Assistente 3D + "Escrever com IA")
| Variável | Valor |
|---|---|
| `GEMINI_API_KEY` | chave criada em https://aistudio.google.com/apikey |
| `GEMINI_MODEL` (opcional) | padrão `gemini-flash-latest` |

Sem a chave, o botão "Assistente IA" simplesmente não aparece para os membros.

## 3. Envio de e-mails (escolha uma opção)
**Gmail:** `SMTP_USER` = seu gmail, `SMTP_PASS` = Senha de App do Google (myaccount.google.com/apppasswords). Limite do Gmail: ~500 e-mails/dia.
**Resend (recomendado para listas grandes):** `RESEND_API_KEY` = re_..., `EMAIL_FROM` = `Central 3D <contato@seudominio.com>` (domínio verificado na Resend).

## 4. Segurança
| Variável | Para quê |
|---|---|
| `SESSION_SECRET` | texto aleatório longo (assina o login do painel e os links de descadastro) |
| `CRON_SECRET` | texto aleatório longo (protege os 3 disparos automáticos do dia) |
| `APP_URL` | `https://plataforma3-d.vercel.app` (usado nos links dos e-mails) |

## Onde usar
- **Membros:** botão laranja "Assistente IA" no canto inferior direito.
- **Você (dono):** Configurações → painel de Automação → aba **Disparo Personalizado**.
  1. Marque produtos, plataformas exclusivas e aceleradores (ou crie um item novo).
  2. Clique em **Escrever com IA** (ou escreva você mesmo).
  3. Escolha "Todos os clientes" ou cole/envie a lista (CSV) de clientes.
  4. Envie um teste para você e depois **Disparar agora**. O aviso também aparece no sino da plataforma.
- Os 3 disparos diários automáticos rodam pelo Vercel Cron às 09:00, 14:00 e 19:30 (Brasília).
