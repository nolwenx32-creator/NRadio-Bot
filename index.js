const { Client, GatewayIntentBits } = require('discord.js');
const {
    joinVoiceChannel,
    getVoiceConnection,
    createAudioPlayer,
    createAudioResource,
    StreamType,
    NoSubscriberBehavior
} = require('@discordjs/voice');
const prism = require('prism-media');
const ffmpegPath = require('ffmpeg-static');
const http = require('http');

if (ffmpegPath) {
    process.env.FFMPEG_PATH = ffmpegPath;
}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const RADIO_URL = process.env.RADIO_URL || 'https://stream10.vestaradio.com/NRadio';

const player = createAudioPlayer({
    behaviors: {
        noSubscriber: NoSubscriberBehavior.Play
    }
});

function createStreamResource(url) {
    const transcoder = new prism.FFmpeg({
        args: [
            '-reconnect', '1',
            '-reconnect_streamed', '1',
            '-reconnect_delay_max', '5',
            '-user_agent', 'Mozilla/5.0',
            '-re',
            '-i', url,
            '-analyzeduration', '0',
            '-loglevel', '0',
            '-f', 's16le',
            '-ar', '48000',
            '-ac', '2'
        ]
    });

    return createAudioResource(transcoder, {
        inputType: StreamType.Raw
    });
}

client.once('clientReady', () => {
    console.log(`Connecté en tant que ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.guild) return;

    const command = message.content.trim();

    if (command === '!radio') {
        const voiceChannel = message.member?.voice?.channel;
        if (!voiceChannel) {
            return message.reply('Rejoins d’abord un salon vocal !');
        }

        try {
            let connection = getVoiceConnection(message.guild.id);
            if (!connection) {
          connection = joinVoiceChannel({
                    channelId: voiceChannel.id,
                    guildId: message.guild.id,
                    adapterCreator: message.guild.voiceAdapterCreator,
                    selfDeaf: true
                });
            }

            const resource = createStreamResource(RADIO_URL);
            player.play(resource);
            connection.subscribe(player);

            return message.reply(`📻 **NRadio** est lancée dans **${voiceChannel.name}** !`);
        } catch (error) {
            console.error('Erreur commande !radio :', error);
            return message.reply(`❌ Erreur lors du lancement : ${error.message}`);
        }
    }

    if (command === '!stop') {
        player.stop();
        const connection = getVoiceConnection(message.guild.id);
        if (connection) {
            connection.destroy();
        }
        return message.reply('⏹️ Radio arrêtée.');
    }
});

player.on('error', (error) => {
    console.error(`Erreur du lecteur audio : ${error.message}`);
});

const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('OK');
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`Serveur HTTP Fly.io en écoute sur ${PORT}`);
});

client.login(process.env.TOKEN || process.env.DISCORD_TOKEN);             
