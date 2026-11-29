@authentication
Feature: 员工登录与访问控制
  作为资金知识中心的员工
  我希望用公司邮箱登录，并且只看到自己有权访问的内容
  以便安全地学习并参加认证

  Background:
    Given 组织中存在一名已注册的学习者
    And 组织中存在一名发布者
    And 组织中存在一名管理员

  Scenario: 员工用正确凭证登录
    When 学习者提交正确的邮箱与口令
    Then 登录成功并获得访问令牌
    And 返回的身份仍是该学习者本人

  Scenario: 登录失败时不泄露账号是否存在
    When 有人使用不存在的邮箱登录
    And 有人使用正确邮箱配错误口令登录
    Then 两种失败得到完全相同的提示
    And 不签发任何访问令牌

  Scenario: 未登录用户不能访问学习数据
    Given 一个没有携带访问令牌的请求
    When 请求学习路径、课时或考试成绩
    Then 请求被拒绝并要求先登录

  Scenario: 学习者不能进入组织洞察
    Given 一名已登录的学习者
    When 请求组织洞察
    Then 请求因权限不足被拒绝

  Scenario: 管理员可以查看组织洞察
    Given 一名已登录的管理员
    When 请求组织洞察
    Then 请求成功并返回按部门与小组汇总的统计

  Scenario: 发布者可以进入发布工作台
    Given 一名已登录的发布者
    When 请求发布工作台内容
    Then 请求成功并返回所有状态的学习内容与认证题库

  Scenario: 学习者不能进入发布工作台
    Given 一名已登录的学习者
    When 请求发布工作台内容
    Then 请求因权限不足被拒绝

  Scenario: 发布者不能进入组织洞察
    Given 一名已登录的发布者
    When 请求组织洞察
    Then 请求因权限不足被拒绝

  Scenario: 管理员同时具备发布与洞察权限
    Given 一名已登录的管理员
    When 请求发布工作台与组织洞察
    Then 两个请求都成功
