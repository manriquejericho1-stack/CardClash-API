function toChoiceJson(choice) {
  return {
    id: choice.id,
    question_id: choice.question_id,
    choice_index: choice.choice_index,
    choice_text: choice.choice_text,
    is_correct: choice.is_correct,
  };
}

function toQuestionJson(question) {
  const choices = Array.isArray(question.choices)
    ? [...question.choices]
        .sort((a, b) => a.choice_index - b.choice_index)
        .map(toChoiceJson)
    : [];

  return {
    id: question.id,
    question_set_id: question.question_set_id,
    position: question.position,
    text: question.text,
    type: question.type,
    time_limit_sec: question.time_limit_sec,
    difficulty: question.difficulty,
    points: question.points,
    choices,
  };
}

function toPlayableChoiceJson(choice) {
  return {
    id: choice.id,
    choice_index: choice.choice_index,
    choice_text: choice.choice_text,
  };
}

function toPlayableQuestionJson(question) {
  const choices = Array.isArray(question.choices)
    ? [...question.choices]
        .sort((a, b) => a.choice_index - b.choice_index)
        .map(toPlayableChoiceJson)
    : [];

  return {
    id: question.id,
    position: question.position,
    text: question.text,
    type: question.type,
    time_limit_sec: question.time_limit_sec,
    difficulty: question.difficulty,
    points: question.points,
    choices,
  };
}

module.exports = {
  toChoiceJson,
  toQuestionJson,
  toPlayableQuestionJson,
};
