# GUIA DE INTEGRAÇÃO: BOT ASTROCART -> FIREBASE

Este guia explica como o seu Bot deve enviar os dados para o banco de dados (Firestore) para que eles apareçam no Dashboard do site AstroWeb.

## 1. Estrutura do Banco de Dados

*   **Banco de Dados**: Cloud Firestore
*   **Coleção**: `profits` (Todo o histórico de vendas vai aqui)

## 2. Formato dos Dados (Schema)

Para cada venda ou transação, o bot deve criar um "Documento" dentro da coleção `profits` com os seguintes campos:

| Campo | Tipo | Descrição Obrigatória |
| :--- | :--- | :--- |
| `userId` | String | **MUITO IMPORTANTE**. É o ID (UID) do dono do painel no Firebase Auth. Sem isso, o usuário não vê a venda. |
| `amount` | Number | O valor da venda (Ex: 150.00). Use ponto para decimais. |
| `description` | String | Nome do produto ou descrição (Ex: "Venda Bot AstroCart"). |
| `date` | Timestamp | A data e hora da venda. Use `admin.firestore.FieldValue.serverTimestamp()`. |
| `paymentMethod` | String | "PIX", "Cartão", "Boleto", etc. |
| `status` | String | "completed", "approved", "pending". (O site mostra "Concluído" se estiver lá). |

---

## 3. Exemplo de Código (Node.js / Discord.js)

Se o seu bot for feito em Node.js, você vai usar a `firebase-admin` (Service Account) para ter permissão total de escrita.

### Instalação
`npm install firebase-admin`

### Código de Exemplo para Salvar Venda

```javascript
const admin = require('firebase-admin');
const serviceAccount = require('./caminho-para-sua-chave-secreta.json');

// Inicializa o Firebase no Bot (apenas uma vez)
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function registrarVenda(usuarioId, valor, metodo) {
  try {
    const novaVenda = {
      userId: usuarioId, // O UID do cliente no Firebase Authentication
      amount: valor,     // Ex: 149.90
      description: "Licença Bot AstroCart",
      paymentMethod: metodo, // Ex: "PIX"
      status: "completed",
      date: admin.firestore.FieldValue.serverTimestamp() // Data automática do servidor
    };

    // Salva na coleção 'profits'
    await db.collection('profits').add(novaVenda);
    
    console.log("✅ Venda registrada com sucesso no Painel Web!");
  } catch (erro) {
    console.error("❌ Erro ao salvar venda:", erro);
  }
}

// Exemplo de uso:
// registrarVenda("ID_DO_USUARIO_LÁ_DO_SITE", 150.00, "PIX");
```

## 4. Sistema de Vínculo (Discord <-> Painel)

Para que o bot saiba **para qual usuário** enviar a venda, precisamos vincular o `Discord ID` da pessoa com o `UID` (ID do Usuário) do Firebase.

### Passo 1: Coleção de Mapeamento
Vamos usar uma coleção auxiliar no Firestore chamada `discord_mappings`.
*   **ID do Documento:** O ID do usuário no Discord (Ex: `123456789...`)
*   **Campos:**
    *   `uid`: O ID do usuário no Firebase Authorization
    *   `email`: Email do usuário (opcional, para conferência)

### Passo 2: O Comando `/vincular_painel`
O usuário digita `/vincular_painel email:seu@email.com` no Discord.
O bot faz o seguinte:
1.  Usa `admin.auth().getUserByEmail(email)` para achar o usuário no Firebase.
2.  Pega o `uid` dele.
3.  Salva no Firestore: `db.collection('discord_mappings').doc(discord_id).set({ uid: uid })`.

---

## 5. Exemplo Completo de Código

Criei um arquivo de exemplo completo chamado [`bot_logic_example.js`](./bot_logic_example.js) que você pode usar como base.

Ele contém:
1.  **Inicialização do Firebase Admin** (necessário chave `.json`).
2.  **Comando Slash `/vincular_painel`**: Faz a verificação e salva o vínculo.
3.  **Função `registrarVendaParaDiscordId`**:
    *   Recebe o ID do Discord de quem vendeu.
    *   Busca o UID correspondente na coleção `discord_mappings`.
    *   Se achar, salva a venda na coleção `profits`.

### Como testar:
1.  Baixe sua chave de serviço no Firebase Console e salve como `firebase-adminsdk.json`.
2.  Copie o código de `bot_logic_example.js`.
3.  Execute o bot.
4.  No Discord, use `/vincular_painel email:seu-email-do-painel@gmail.com`.
5.  Se der sucesso, simule uma venda chamando a função `registrarVendaParaDiscordId`.
6.  A venda aparecerá automaticamente na página de Transações do site!

## 6. Dúvidas Comuns

*   **Onde consigo a chave json?**
    *   No Firebase Console: Configurações do Projeto -> Contas de Serviço -> Gerar nova chave privada.
*   **Segurança:**
    *   Nunca envie o arquivo `firebase-adminsdk.json` para o GitHub ou compartilhe publicamente. Ele dá acesso total ao seu banco de dados.

## 7. Segurança (Blindando o Banco de Dados)

Para impedir hackers de verem vendas de outros usuários ou bagunçarem o banco, você **PRECISA** configurar as Regras de Segurança no Firebase Console.

1.  Vá no **Firebase Console** > **Firestore Database** > Aba **Regras**.
2.  Apague tudo que estiver lá e cole o seguinte código (também disponível no arquivo `firestore.rules`):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Regra 1: Coleção 'profits' (Vendas)
    // - LEITURA: Apenas o dono dos dados (userId == auth.uid)
    // - ESCRITA: Ninguém (apenas o Bot via Admin SDK, que ignora regras, consegue escrever)
    match /profits/{document=**} {
      allow read: if request.auth != null && request.auth.uid == resource.data.userId;
      allow write: if false; 
    }

    // Regra 2: Coleção 'discord_mappings' (Vínculos)
    // - Ninguém acessa do frontend (site), apenas o Bot no backend.
    match /discord_mappings/{document=**} {
      allow read, write: if false;
    }
  }
}
```

3.  Clique em **Publicar**.

**O que isso faz?**
*   Se um hacker tentar ler `db.collection('profits')`, o Firebase bloqueia.
*   Se o SEU SITE tentar ler, o Firebase verifica: "Esse usuário é dono desse dado?". Se sim, libera. Se não, bloqueia.
*   O Bot (backend) usa a "Chave Mestra" (Service Account), então ele ignora essas regras e consegue escrever tudo livremente.

