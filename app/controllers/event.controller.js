const Joi = require('joi');
const Users = require('../models/user.model');
const Events = require('../models/event.model');
const authenticate = require('../middleware/authenticate');
const { checkEventFields } = require('../utils/profanity');// increase profanity

/** 创建/更新字段校验 */
const createSchema = Joi.object({
  name: Joi.string().min(1).required(),
  description: Joi.string().min(1).required(),
  location: Joi.string().min(1).required(),
  start: Joi.number().integer().min(1).required(),
  close_registration: Joi.number().integer().required().min(1),
  max_attendees: Joi.number().integer().min(1).required()
}).unknown(false);

const patchSchema = Joi.object({
  name: Joi.string().min(1),
  description: Joi.string().min(1),
  location: Joi.string().min(1),
  start: Joi.number().integer().min(1),
  close_registration: Joi.number().integer().min(1),
  max_attendees: Joi.number().integer().min(1)
}).min(1).unknown(false);

/** 业务时间校验 */
function validateTime(start, close_registration) {
  const now = Date.now();
  if (start <= now) return 'Start time must be in the future';
  if (close_registration > start) return 'Registration cannot end after start time';
  return null;
}

/** POST /events - 创建活动 */
exports.create = [authenticate, async (req, res) => {
  const { error, value } = createSchema.validate(req.body);
  if (error) return res.status(400).json({ error_message: error.message });

  const terr = validateTime(value.start, value.close_registration);
  if (terr) return res.status(400).json({ error_message: terr });

   if (checkEventFields(value)) {
    return res.status(400).json({ error_message: 'Profanity detected' });
  }
  try {
    // 仅创建活动，不把作者自动加入 attendees（统一在人数/容量处 +1 计入作者）
    const event_id = await Events.create({ ...value, creator_id: req.user.user_id });
    await Events.addAttendee(event_id, req.user.user_id);
    return res.status(201).json({ event_id });
  } catch (err) {
    return res.sendStatus(500);
  }
}];

/** PATCH /event/:event_id - 更新活动（作者本人） */
exports.update = [authenticate, async (req, res) => {
  const { error, value } = patchSchema.validate(req.body);
  if (error) return res.status(400).json({ error_message: error.message });

  const id = Number(req.params.event_id);
  try {
    const ev = await Events.getById(id);
    if (!ev) return res.sendStatus(404);
    if (Number(ev.creator_id) !== Number(req.user.user_id)) return res.sendStatus(403);

    const merged = {
      name: value.name ?? ev.name,
      description: value.description ?? ev.description,
      location: value.location ?? ev.location,
      start: value.start ?? ev.start_date,
      close_registration: value.close_registration ?? ev.close_registration,
      max_attendees: value.max_attendees ?? ev.max_attendees
    };

    if ('start' in value || 'close_registration' in value) {
      const terr = validateTime(merged.start, merged.close_registration);
      if (terr) return res.status(400).json({ error_message: terr });
    }
    if (checkEventFields(merged)) {
      return res.status(400).json({ error_message: 'Profanity detected' });
    }

    await Events.update(id, merged);
    return res.sendStatus(200);
  } catch {
    return res.sendStatus(500);
  }
}];

/** DELETE /event/:event_id - 归档（不是物理删除） */
exports.remove = [authenticate, async (req, res) => {
  const id = Number(req.params.event_id);
  try {
    const ev = await Events.getById(id);
    if (!ev) return res.sendStatus(404);
    if (Number(ev.creator_id) !== Number(req.user.user_id)) return res.sendStatus(403);
    await Events.archive(id); // close_registration = -1
    return res.sendStatus(200); // 幂等：再次删除也 200
  } catch {
    return res.sendStatus(500);
  }
}];

/** POST /event/:event_id - 报名 */
exports.register = [authenticate, async (req, res) => {
  const id = Number(req.params.event_id);
  try {
    const ev = await Events.getById(id);
    if (!ev) return res.sendStatus(404);

    // 作者不能报名（直接视为“已报名”）
    if (Number(ev.creator_id) === Number(req.user.user_id)) {
      return res.status(403).json({ error_message: 'You are already registered' });
    }

    // 报名关闭或已归档
    const now = Date.now();
    if (ev.close_registration === -1 || now > ev.close_registration) {
      return res.status(403).json({ error_message: 'Registration is closed' });
    }

    // 已经报名
    const isAttending = await Events.isUserAttending(id, req.user.user_id);
    if (isAttending) {
      return res.status(403).json({ error_message: 'You are already registered' });
    }

    // 容量检查：当前报名人数（不含作者）+ 作者 1
   const currentAttendees = await Events.countAttendees(id);
    if (ev.max_attendees !== -1 && currentAttendees >= ev.max_attendees) {
      return res.status(403).json({ error_message: 'Event is at capacity' });
    }


    await Events.addAttendee(id, req.user.user_id);
    return res.sendStatus(200);
  } catch {
    return res.sendStatus(500);
  }
}];

/** GET /event/:event_id - 详情 */
exports.getOne = async (req, res) => {
  const id = Number(req.params.event_id);
  try {
    const ev = await Events.getById(id);
    if (!ev) return res.sendStatus(404);

    const token = req.header('X-Authorization');
    const authUser = token ? await Users.findBySessionToken(token) : null;

    const creator = await Events.getCreator(ev.creator_id);
    const rawAttendeesCount = await Events.countAttendees(id); // 不含作者
    const qs = await Events.listQuestions(id); // 已按 question_id DESC

    const body = {
      event_id: ev.event_id,
      creator,
      name: ev.name,
      description: ev.description,
      location: ev.location,
      start: ev.start_date,                 // 映射回 API 字段名 start
      close_registration: ev.close_registration,
      max_attendees: ev.max_attendees,
      number_attending: rawAttendeesCount, // 计入作者
      questions: qs.map((q) => ({
        question_id: q.question_id,
        question: q.question,
        votes: q.votes,
        asked_by: { user_id: q.user_id, first_name: q.first_name }
      }))
    };

    // 只有作者能看到 attendees 列表
    if (authUser && Number(authUser.user_id) === Number(ev.creator_id)) {
      body.attendees = await Events.listAttendees(id);
    }
    return res.status(200).json(body);
  } catch {
    return res.sendStatus(500);
  }
};

/** 取消报名 */
exports.unregister = [authenticate, async (req, res) => {
  const { event_id } = req.params;
  const authUser = req.user;

  try {
    // 检查活动是否存在
    const event = await Events.getById(event_id);
    if (!event) return res.status(404).json({ message: 'Resource not found' });

    // 作者不能取消报名（因为作者本来就不在attendees表中）
    if (authUser.user_id === event.creator_id) {
      return res.status(400).json({ message: 'Event creator cannot unregister' });
    }

    // 检查是否已经报名
    const isAttending = await Events.isUserAttending(event_id, authUser.user_id);
    if (!isAttending) {
      return res.status(400).json({ message: 'User is not registered for this event' });
    }

    // 执行取消报名
    await Events.removeAttendee(event_id, authUser.user_id);
    return res.status(200).json({ message: 'Successfully unregistered' });
  } catch {
    return res.sendStatus(500);
  }
},

/** GET /search - 搜索/分页 */
exports.search = async (req, res) => {
  const { limit = 20, offset = 0, status, q } = req.query;
  const allowed = [undefined, 'OPEN', 'ARCHIVE', 'MY_EVENTS', 'ATTENDING'];
  if (!allowed.includes(status)) return res.sendStatus(400);

  try {
    const token = req.header('X-Authorization');
    const authUser = token ? await Users.findBySessionToken(token) : null;
    if ((status === 'MY_EVENTS' || status === 'ATTENDING') && !authUser) {
      return res.sendStatus(400);
    }

    const rows = await Events.search({
      limit,
      offset,
      status,
      query: q,
      authUserId: authUser?.user_id
    });
    return res.status(200).json(rows);
  } catch {
    return res.sendStatus(500);
  }
  }];
