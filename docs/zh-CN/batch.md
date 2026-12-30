[中文首页](../../README.zh-CN.md) · [English](../en/batch.md) · [安装教程](../../INSTALL.zh-CN.md) · [下载和试跑工作流](../../workflows/README.zh-CN.md)

# 批量采集后，怎样把重复网址写回各自的行

假设 A 和 B 是两条业务记录，网址完全相同，B 先完成。只按网址查表会改错行。让 **Source Row** 标记来源，让 **Task ID** 标记这一次采集。以后查询只需要后者，回填时两者一起核对。

## 先用两条数据试一次

用[测试数据](../../examples/batch.csv)准备一张任务表。A、B 是演示用的来源键。多次提交同一来源时加批次前缀，例如 `may-A` 和 `june-A`。避免把排序后会改变的行号当成长期标识。

1. 创建一条 Zap，使用上游提供的行项目，或者在 **Start Batch Tasks → Pages (1–4)** 手动添加两个项目进行测试。两项的 **Page URL** 都填 `https://example.com/`，**Source Row** 分别填 `A`、`B`。两个普通表格行会分别触发工作流，不能自动拼成一个批次。
2. 在 **Test** 中查看 **Accepted Count** 以及每个项目的 **Submission State**。一次最多 4 项，动作先检查全部输入，再逐条提交。受理数只表示已创建任务。
3. 分别把 **Source Row**、**Position**、**Submission State** 和 **Task ID** 写回对应记录。以下编号只作示意。实际操作请在加号菜单选择本次运行的输出。

| Source Row | Position | Submission State | Task ID | 下次查询 |
| --- | --- | --- | --- | --- |
| A | 1 | accepted | 任务甲 | 查甲，写回 A |
| B | 2 | accepted | 任务乙 | 查乙，写回 B |

## 再建一条只查询的 Zap

用定时触发器和表格查找步骤，每轮取一条已受理、有编号且尚未完成的记录。**Get Page Result → Task ID** 选这一条记录的编号。每次只传一个编号。示例表的 `submission_state` 存最初的受理状态，`ready` 存每次查询的就绪结果。

- **Ready = False** 时把 `ready` 设为 False，保留编号。下次触发再查，避免一个步骤里一直等待。
- **Ready = True** 时核对 Task ID，按来源键找到原行，将标题写入 `title` 并把 `ready` 设为 True。如需正文可单独保存。若要验证顺序无关，先查 B 再查 A。
- 单条慢网页直接用 **Start Page Task**，保存来源键、Task ID 和 Status，再走同一条查询流程。

## 只有部分项目受理时

| Submission State | 怎样处理 |
| --- | --- |
| accepted | 保存编号，后面只查结果。若写表失败，从 Zap History 找回编号 |
| rejected | 核对该条输入，改好后只提交这一条 |
| not_attempted | 本次没有发起该条请求，排除前一条问题后单独补交 |
| rate_limited、auth、permission、credits | 先等限流解除，或修复连接、权限和额度。逐条核对后再补交 |
| unconfirmed | 服务可能已受理，先对照任务历史，不能确认时停止自动重试 |

部分失败时，某些条目没有 Task ID。按原始项目里的 **Position + Source Row** 核对结果，避免空值被省略后，按两个列表的下标错误配对。

**验收**　两条记录保留各自的任务号。先写 B 后写 A，两条记录均正确更新。再次查询时没有已完成的记录进入待查队列。

[继续学习网站分页](pagination.md)
