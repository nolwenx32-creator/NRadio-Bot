      const { Client, GatewayIntentBits } = require('discord.js');
const { 
    joinVoiceChannel, 
    createAudioPlayer, 
    createAudioResource, 
    AudioPlayerStatus,
    VoiceConnectionStatus,
    entersState
} = require('@discordjs/voice');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const RADIO_URL = 'https://stream10.vestaradio.com/NRadio';
const player = createAudioPlayer();

client.once('ready', () => {
    console.log(`Connecté en tant que ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    if (message.content === '!radio') {
        const channel = message.member?.voice.channel;
        if (!channel) {
            return message.reply('Rejoins d\'abord un salon vocal !');
        }

        try {
            const connection = joinVoiceChannel({
                channelId: channel.id,
                guildId: channel.guild.id,
                adapterCreator: channel.guild.voiceAdapterCreator,
                selfDeaf: true
            });

            // Délai augmenté à 30 secondes pour éviter l'erreur "The operation was aborted"
            await entersState(connection, VoiceConnectionStatus.Ready, 30_000);

            const resource = createAudioResource(RADIO_URL);
            player.play(resource);
            connection.subscribe(player);

            message.reply('📻 **NRadio** est lancée dans le salon vocal !');
        } catch (error) {
            console.error(error);
            message.reply(`❌ Erreur lors du lancement : ${error.message}`);
        }
    }

    if (message.content === '!stop') {
        const connection = joinVoiceChannel({
            channelId: message.member?.voice.channel?.id,
            guildId: message.guild.id,
            adapterCreator: message.guild.voiceAdapterCreator,
        });
        player.stop();
        connection.destroy();
        message.reply('⏹️ Radio arrêtée.');
    }
});

player.on('error', error => {
    console.error(`Erreur du lecteur audio : ${error.message}`);
});

client.login(process.env.TOKEN);
