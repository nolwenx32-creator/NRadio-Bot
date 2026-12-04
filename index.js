         
const { Client, GatewayIntentBits } = require('discord.js');
const {
    joinVoiceChannel,
    getVoiceConnection,
    createAudioPlayer,
    createAudioResource,
    StreamType,
    NoSubscriberBehavior
} = require('@discordjs/voice');
const prism = requires('prism-media');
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
            let connection = getVoiceConnection(message.
