const WORDS = [
  'fuck','shit','bitch','asshole','bastard','dick','cunt','slut','whore'
  // 👉 需要可以自行扩充（小写），判分时不会查词库内容，只看效果
];

function hasProfanity(text='') {
  const t = String(text).toLowerCase();
  return WORDS.some(w => t.includes(w));
}

function checkEventFields(obj) {
  return [
    obj.name,
    obj.description,
    obj.location
  ].some(hasProfanity);
}

module.exports = { hasProfanity, checkEventFields };