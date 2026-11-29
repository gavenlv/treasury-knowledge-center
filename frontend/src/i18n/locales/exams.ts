import type { Dictionary } from './shell'

/** Certification, exam, result and badge pages. */
export const exams: Dictionary = {
  // Certification detail
  'Certification not available': '该认证不可用',
  'It may have been retired or replaced by a new version.': '可能已下线或被新版本取代。',
  'Back to catalogue': '返回目录',
  'Resume exam': '继续考试',
  'Preparing exam…': '正在准备考试…',
  'Retake exam': '重考',
  'Start exam': '开始考试',
  'Certified until {date}': '认证有效期至 {date}',
  'Complete the module': '完成模块',
  'Timed, closed-book assessment — the timer starts as soon as you begin.':
    '限时闭卷考试——开始后即计时。',
  'Every question is multiple-select. Select all correct options; partial matches score zero.':
    '所有题目均为多选。请选出全部正确选项；漏选或多选均不得分。',
  'You need {pass}% to pass. {questions} questions in {minutes} minutes.':
    '通过分数线 {pass}%。共 {questions} 道题，限时 {minutes} 分钟。',
  'A pass issues a badge valid for {months} months. New versions supersede older badges.':
    '通过后签发有效期为 {months} 个月的徽章。新版本会取代旧徽章。',
  'All {level}-level lessons and knowledge checks must be completed before you can start.':
    '需先完成所有{level}级课时和知识检查才能开始。',
  'All lessons and knowledge checks in the module must be completed before you can start.':
    '需先完成模块内所有课时和知识检查才能开始。',
  'Assessment rules': '考试规则',
  'Your record': '你的记录',
  'Attempt history': '考试记录',
  'Version locked at the time of attempt': '以考试时的版本为准',
  'No attempts yet.': '暂无考试记录。',
  'You are ready to start.': '你可以开始考试了。',
  'Complete the module first.': '请先完成模块。',
  'Exam details': '考试详情',
  '{count} minutes': '{count} 分钟',
  'Valid {months} months': '有效期 {months} 个月',
  'Valid for': '有效期',
  'Unable to start exam.': '无法开始考试。',
  'Your previous badge expired. You can retake this version while it remains active.':
    '你之前的徽章已过期。在本版本仍有效期间，你可以重考。',
  'Best score': '最佳成绩',
  'across {count} attempts': '共 {count} 次考试',
  'Version policy': '版本政策',
  'Badges are pinned to the version you passed. When a new version becomes active, this badge is marked superseded and expires at the end of its validity window. Retake the current version to stay certified.':
    '徽章绑定在你通过的版本上。当新版本启用后，该徽章将被标记为已被取代，并在有效期结束时过期。重考当前版本以保持认证有效。',
  'Admin view: certification id': '管理员视图：认证 ID',
  '{count} of {total} questions': '{total} 道题中的 {count} 道',

  // Result review
  'Certification passed': '认证通过',
  'Not passed yet': '暂未通过',
  'Version {version} · submitted {date}': '版本 {version} · 提交于 {date}',
  'Badge issued': '已签发徽章',
  'You scored {score}% against a {pass}% pass mark. Review the explanations below, revisit the module, and retake when you are ready — there is no penalty for another attempt.':
    '你的得分 {score}%，通过分数为 {pass}%。请查看下方解析、回顾模块内容，准备好后再次考试——重考没有惩罚。',
  'Answer review': '答案回顾',
  'Question breakdown': '题目解析',
  '{correct} correct · {incorrect} incorrect': '答对 {correct} 题 · 答错 {incorrect} 题',
  'Question {index}': '第 {index} 题',
  'Your pick': '你的选择',
  'Explore more certifications': '探索更多认证',
  'Try another certification': '尝试其他认证',
  'Result unavailable': '结果不可用',
  'This attempt could not be found.': '未找到该次考试。',
}
