    const { Client, GatewayIntentBits } = require('discord.js');
const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  StreamType,
  AudioPlayerStatus,
  NoSubscriberBehavior,
  entersState,
  VoiceConnectionStatus,
} = require('@discordjs/voice');
const { spawn } = require('child_process');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

const RADIO_URL = process.env.RADIO_URL || 'https://stream10.vestaradio.com/NRadio';

const player = createAudioPlayer({
  behaviors: {
    noSubscriber: NoSubscriberBehavior.Play,
  },
});

function createStreamResource(url) {
  const ffmpeg = spawn('ffmpeg', [
    '-reconnect', '1',
    '-reconnect_streamed', '1',
    '-reconnect_delay_max', '5',
    '-i', url,
    '-f', 's16le',
    '-ar', '48000',
    '-ac', '2',
    'pipe:1',
  ]);

  ffmpeg.on('error', (err) => {
    console.error('Erreur spawn ffmpeg :', err);
  });

  ffmpeg.stderr.on('data', (data) => {
    const msg = data.toString();
    if (msg.toLowerCase().includes('error') || msg.toLowerCase().includes('failed')) {
      console.error('FFmpeg log :', msg.trim());
    }
  });

  return createAudioResource(ffmpeg.stdout, {
    inputType: StreamType.Raw,
  });
}

client.once('clientReady', () => {
  console.log(`Connecté en tant que ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  const content = message.content.trim();
  if (content === '!radio' || content.toLowerCase() === 'paradio') {
    const voiceChannel = message.member?.voice?.channel;
    if (!voiceChannel) {
      return message.reply('Rejoins d’abord un salon vocal !');
    }

    try {
      const connection = joinVoiceChannel({
        channelId: voiceChannel.id,
        guildId: message.guild.id,
        adapterCreator: message.guild.voiceAdapterCreator,
      });

      await entersState(connection, VoiceConnectionStatus.Ready, 15_000);

      const resource = createStreamResource(RADIO_URL);
      player.play(resource);
      connection.subscribe(player);

      await message.reply(`Radio lancée dans **${voiceChannel.name}** !`);
    } catch (err) {
      console.error('Erreur commande !radio :', err);
      await message.reply(`Erreur lors du lancement : \`${err.message}\``);
    }
  }
});

player.on(AudioPlayerStatus.Playing, () => {
  console.log('Lecture audio démarrée.');
});

player.on('error', (error) => {
  console.error('Erreur lecteur audio :', error);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection :', err);
});

client.login(process.env.DISCORD_TOKEN);
