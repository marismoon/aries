---
"@marismoon/ui": patch
"@marismoon/shell": patch
---

统一明暗主题的七档字号和三档字重。自定义样式请将 `--text-label` 和 `--metric-note-size` 迁移至 `--text-caption`，将 `--metric-label-size` 和 `--metric-value-size` 分别迁移至 `--text-control` 和 `--text-metric`。

移动端验证码可见数字使用 16px。实时图端点和雷达图维度名统一使用 12px，`RadarLabels` 保留 `fontSize` 属性以兼容已有调用，传入的数值不再改变维度名字号。
