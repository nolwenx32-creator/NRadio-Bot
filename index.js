const { Client, GatewayIntentBits } = require('discord.js');
const {
    joinVoiceChannel,
    createAudioPlayer,
    createAudioResource,
    NoSubscriberBehavior
} = require('@discordjs/voice');
const ffmpegPath = require('ffmpeg-static');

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
            const connection = joinVoiceChannel({
                channelId: voiceChannel.id,
                guildId: message.guild.id,
                adapterCreator: message.guild.voiceAdapterCreator,
                selfDeaf: true
            });

            const resource = createAudioResource(RADIO_URL);
            player.play(resource);
            connection.subscribe(player);

            return message.reply(`📻 **NRadio** est lancée dans **${voiceChannel.name}** !`);
        } catch (error) {
            console.error('Erreur commande !radio :', error);
            return message.reply(`❌ Erreur lors du lancement : ${error.message}`);
        }
    }

    if (command === '!stop') {
        const voiceChannel = message.member?.voice?.channel;
        player.stop();

        if (voiceChannel) {
            const connection = joinVoiceChannel({
                channelId: voiceChannel.id,
                guildId: message.guild.id,
                adapterCreator: message.guild.voiceAdapterCreator,
                selfDeaf: true
            });
            connection.destroy();
        }

        return message.reply('⏹️ Radio arrêtée.');
    }
});

player.on('error', (error) => {
    console.error(`Erreur du lecteur audio : ${error.message}`);
});

client.login(process.env.TOKEN || process.env.DISCORD_TOKEN);
