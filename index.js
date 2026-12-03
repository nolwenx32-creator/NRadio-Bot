const { Client, GatewayIntentBits } = require('discord.js');
const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  StreamType,
  NoSubscriberBehavior,
  AudioPlayerStatus
} = require('@discordjs/voice');
const prism = require('prism-media');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
  ]
});

const RADIO_URL = 'https://stream10.vestaradio.com/NRadio';

let player;
let currentConnection;

function createRadioStream() {
  const demuxer = new prism.opus.OggLogicalBitstream({
    opusHead: false,
    pageSizeControl: {
      maxPackets: 10
    }
  });

  return demuxer;
}

function startRadio(voiceChannel) {
  currentConnection = joinVoiceChannel({
    channelId: voiceChannel.id,
    guildId: voiceChannel.guild.id,
    adapterCreator: voiceChannel.guild.voiceAdapterCreator
  });

  if (!player) {
    player = createAudioPlayer({
      behaviors: {
        noSubscriber: NoSubscriberBehavior.Play
      }
    });

    player.on('error', (err) => {
      console.error('Erreur lecteur audio :', err);
    });

    player.on(AudioPlayerStatus.Idle, () => {
      const nextResource = createAudioResource(RADIO_URL, {
        inputType: StreamType.Arbitrary
      });
      player.play(nextResource);
    });
  }

  const resource = createAudioResource(RADIO_URL, {
    inputType: StreamType.Arbitrary
  });

  player.play(resource);
  currentConnection.subscribe(player);
}

client.once('ready', () => {
  console.log(`Connecté en tant que ${client.user.tag} !`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  if (message.content === '!ping') {
    return message.reply('Pong !');
  }

  if (message.content === '!radio') {
    const voiceChannel = message.member?.voice?.channel;
    if (!voiceChannel) {
      return message.reply('Rejoins d’abord un salon vocal !');
    }

    try {
      startRadio(voiceChannel);
      return message.reply(`Lecture de **NRadio** lancée dans **${voiceChannel.name}** !`);
    } catch (error) {
      console.error(error);
      return message.reply('Impossible de lancer la radio.');
    }
  }

  if (message.content === '!stop') {
    if (player) player.stop();
    if (currentConnection) {
      currentConnection.destroy();
      currentConnection = null;
    }
    return message.reply('Radio arrêtée.');
  }
});

client.login(process.env.DISCORD_TOKEN);
