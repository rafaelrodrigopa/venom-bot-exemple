const venom = require('venom-bot');
const OpenAI = require('openai');
const dotenv = require('dotenv');
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

dotenv.config();

// Configurar o cliente OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Criar pasta para salvar áudios, se não existir
const audiosDir = path.join(__dirname, 'audios');
if (!fs.existsSync(audiosDir)) fs.mkdirSync(audiosDir);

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

  client.onMessage(async (message) => {
    if (!message.isGroupMsg && !message.fromMe) {

      let texto = message.body;

      // Se for áudio
      if (message.type === 'ptt' || message.type === 'audio') {
        console.log("🎤 Áudio recebido... transcrevendo");

        const filePath = path.join(audiosDir, `${message.t}.ogg`);
        const buffer = Buffer.from(message.body, 'base64');
        fs.writeFileSync(filePath, buffer);

        try {
          const transcription = await openai.audio.transcriptions.create({
            file: fs.createReadStream(filePath),
            model: "gpt-4o-transcribe",
          });

          texto = transcription.text;
          console.log("📝 Transcrição:", texto);
        } catch (err) {
          console.error("Erro ao transcrever:", err);
          await client.sendText(message.from, "⚠️ Não consegui entender o áudio. Pode tentar digitar?");
          fs.unlinkSync(filePath); // apagar arquivo mesmo em caso de erro
          return;
        }

        // Apagar arquivo de áudio após transcrever
        fs.unlinkSync(filePath);
      }

      // Agora `texto` é a mensagem digitada ou a transcrição do áudio
      try {
        const completion = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: "Você é um atendente de vendas para uma loja de motos. Responda de forma simpática, curta e objetiva."
            },
            { role: "user", content: texto }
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
