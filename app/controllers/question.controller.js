const Joi = require('joi');
const authenticate = require('../middleware/authenticate');
const Events = require('../models/event.model');
const Questions = require('../models/question.model');
const { hasProfanity } = require('../utils/profanity');


const askSchema = Joi.object({
  question: Joi.string().min(1).required()
}).unknown(false);

exports.ask = [authenticate, async (req, res) => {
  const { error, value } = askSchema.validate(req.body);
  if (error) return res.status(400).json({ error_message: error.message });

   if (hasProfanity(value.question)) {
    return res.status(400).json({ error_message: 'Profanity detected' });
  }
  const event_id = Number(req.params.event_id);
  try {
    const ev = await Events.getById(event_id);
    if (!ev) return res.sendStatus(404);
    if (ev.creator_id === req.user.user_id) return res.sendStatus(403);

    const attending = await Events.isUserAttending(event_id, req.user.user_id);
    if (!attending) return res.sendStatus(403);

    const question_id = await Questions.create({
      question: value.question,
      asked_by: req.user.user_id,
      event_id
    });
    return res.status(201).json({ question_id });
  } catch {
    return res.sendStatus(500);
  }
}];


exports.remove = [authenticate, async (req, res) => {
  const qid = Number(req.params.question_id);
  try {
    const q = await Questions.getById(qid);
    if (!q) return res.sendStatus(404);

    const creatorId = await Questions.getEventCreatorIdForQuestion(qid);
    const isAuthor = q.asked_by === req.user.user_id;
    const isCreator = creatorId === req.user.user_id;
    if (!isAuthor && !isCreator) return res.sendStatus(403);

    await Questions.deleteById(qid);
    return res.sendStatus(200);
  } catch {
    return res.sendStatus(500);
  }
}];


exports.upvote = [authenticate, async (req, res) => {
  const qid = Number(req.params.question_id);
  try {
    const q = await Questions.getById(qid);
    if (!q) return res.sendStatus(404);
    if (await Questions.hasUserVoted(qid, req.user.user_id)) return res.sendStatus(403);
    await Questions.recordVote(qid, req.user.user_id, +1);
    return res.sendStatus(200);
  } catch {
    return res.sendStatus(500);
  }
}];

exports.downvote = [authenticate, async (req, res) => {
  const qid = Number(req.params.question_id);
  try {
    const q = await Questions.getById(qid);
    if (!q) return res.sendStatus(404);
    if (await Questions.hasUserVoted(qid, req.user.user_id)) return res.sendStatus(403);
    await Questions.recordVote(qid, req.user.user_id, -1);
    return res.sendStatus(200);
  } catch {
    return res.sendStatus(500);
  }
}];
