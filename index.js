const venom = require('venom-bot');
const OpenAI = require('openai');
const dotenv = require('dotenv');
const puppeteer = require('puppeteer');

dotenv.config();

// Configurar o cliente OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Iniciar Venom Bot
venom.create({
  session: 'chatgpt-whatsapp',
  multidevice: true,
  browserArgs: ['--headless=new'],
  puppeteerOptions: {
    executablePath: '/Users/rafaelrpa/Library/Caches/puppeteer/chrome/mac-116/chrome-mac/Chromium.app/Contents/MacOS/Chromium'
  }
})
.then((client) => start(client))
.catch((err) => console.log(err));


async function start(client) {
  // Envia mensagem logo ao iniciar
  await client.sendText('5511952119635@c.us', '🤖 Bot iniciado com sucesso!');

  client.onMessage(async (message) => {
    if (!message.isGroupMsg && !message.fromMe) {
      console.log("📩 Mensagem recebida:", message.body);

      try {
        const completion = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: "Você é um atendente de vendas para uma loja de motos. Responda de forma simpática, curta e objetiva." },
            { role: "user", content: message.body }
          ],
        });

        const resposta = completion.choices[0].message.content;
        console.log("🤖 Resposta:", resposta);

        await client.sendText(message.from, resposta);

      } catch (error) {
        console.error("Erro ao chamar GPT:", error);
        await client.sendText(message.from, "⚠️ Desculpe, estou com dificuldades para responder agora.");
      }
    }
  });
}
