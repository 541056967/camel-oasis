import { rewardBoard } from "./reward-board";
import type { Hit } from "./table";
import { drawCamelThumb, drawOrigamiCamel, drawTicketThumb } from "./cards";
import { drawTitleBanner } from "./prompts";
import { practice } from "./lessons";
import type { Button, Label } from "./race";

const pages = [
  {
    tab: "掷骰叠放",
    title: "谁会一起走？",
    lines: [
      "每人带 3 金币出发，终局金币最多者获胜。",
      "每回合只做一件事。你可以掷骰、放观众牌，",
      "也可以取赛段预测卡，或暗投最终预测。",
      "掷骰走 1～3 格，赛段结算时每掷一次赚 1 币。",
      "下层带着上层走。同格时，上面的排名靠前。",
    ],
    buttons: ["红骰 2 点", "蓝骰 2 点"],
    feedback: [
      "红在下，蓝在上。试着掷一颗骰子。",
      "红带蓝走两格，蓝仍然领先。",
      "蓝独自前进，红留在原地。",
    ],
  },
  {
    tab: "疯狂骆驼",
    title: "当心反向搭车",
    lines: [
      "黑白骆驼逆向走，不参加排名。",
      "灰骰决定它们走几格。通常按骰面选颜色，",
      "只有一只载着彩驼时，优先移动那一只。",
      "黑白直接叠在一起时，优先移动上面那只。",
      "试试白色骰面，看看谁会带走红骆驼。",
    ],
    buttons: ["灰骰 · 白 2 点"],
    feedback: [
      "黑驼载着红驼，白驼在远处空载。",
      "黑驼载客优先，带红驼退到第 3 格。",
    ],
  },
  {
    tab: "观众牌",
    title: "落在牌上会怎样？",
    lines: [
      "选第 2～16 格的高亮空位，再选牌面。",
      "每人一张，可以移动，不能紧挨别人的牌。",
      "有骆驼落在牌上，牌主立即获得 1 金币。",
      "＋1 顺行一格，叠到上面。",
      "−1 反向一格，钻到下面。赛段结束收回。",
    ],
    buttons: ["放 ＋1", "放 −1"],
    feedback: [
      "红驼将走到第 5 格，试着放一张牌。",
      "红驼再走一格，叠在蓝驼上方。",
      "红驼退回一格，钻到绿驼下方。",
    ],
  },
  {
    tab: "赛段预测",
    title: "这张卡能赚多少？",
    lines: [
      "选一色取顶牌，面值依次为 5、3、2、2。",
      "六颗骰子掷出五颗，本赛段就结算。",
      "第一名赚卡面金额，第二名赚 1 币，",
      "其余每张扣 1 币。结算后卡牌和骰子重置。",
      "假设你拿了红色 5 币卡，试选红驼的名次。",
    ],
    buttons: ["第一", "第二", "第三"],
    feedback: [
      "点选名次，查看这张卡的收益。",
      "第一名，按面值赚 5 金币。",
      "第二名，无论面值都赚 1 金币。",
      "未进前二，扣 1 金币。",
    ],
  },
  {
    tab: "最终预测",
    title: "越早猜对，赚得越多",
    lines: [
      "每色只有一张最终预测卡，暗投冠军或垫底。",
      "同一颜色用过就不能再投。",
      "有骆驼越过赛道边界，先结算当前赛段，",
      "再分别按投卡顺序揭晓冠军和垫底预测。",
      "猜对依次赚 8、5、3、2、1 币，之后仍赚 1 币。",
    ],
    buttons: [],
    feedback: [],
  },
];
export class Guide {
  page = 0;
  choice = 0;
  select(i: number) {
    this.page = i;
    this.choice = 0;
  }
  draw(
    g: CanvasRenderingContext2D,
    W: number,
    H: number,
    cx: number,
    label: Label,
    pill: Button,
    close: (done: boolean) => void,
    hit: Hit,
    fibre?: CanvasImageSource,
    online?: string,
  ) {
    const p = pages[this.page],
      x = cx - 367,
      y = H / 2 - 190,
      ink = "#4a301f",
      rust = "#943a25";
    g.save();
    g.fillStyle = "#2d190da6";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#794723";
    g.fillRect(x - 2, y + 4, 738, 384);
    g.fillStyle = "#fff0cb";
    g.fillRect(x, y, 734, 380);
    if (fibre) {
      g.globalAlpha = 0.16;
      g.drawImage(fibre, x, y, 734, 380);
      g.globalAlpha = 1;
    }
    g.strokeStyle = "#ba8a51";
    g.strokeRect(x + 6, y + 6, 722, 368);
    drawTitleBanner(g, cx, y + 5, "赛道手册", {
      badge: this.page + 1 + " / 5",
      fibre,
    });
    pages.forEach((q, i) =>
      pill(
        q.tab,
        x + 21 + i * 140,
        y + 39,
        132,
        () => this.select(i),
        i === this.page,
      ),
    );
    label(p.title, x + 26, y + 116, 23, rust);
    p.lines.forEach((line, i) =>
      label(line, x + 26, y + 155 + i * 29, 16, ink),
    );
    const mid = x + 550;
    g.fillStyle = "#e7c38c77";
    g.fillRect(mid - 163, y + 98, 326, 210);
    if (this.page < 3) {
      const s = practice(this.page, this.choice);
      for (let j = 2; j <= 6; j++) {
        const a = mid + (j - 4) * 60;
        g.fillStyle = j === 5 ? "#d89e59" : "#fff2d1";
        g.fillRect(a - 28, y + 193, 56, 25);
        label(String(j), a, y + 206, 15, ink, true);
        s.track[j]?.forEach((c, k) => {
          const b = y + 178 - 33 * k;
          if (c === "black" || c === "white") {
            g.save();
            g.translate(a, b);
            g.scale(0.86, 0.86);
            drawOrigamiCamel(
              g,
              { main: "#454049", deep: "#27232b", light: "#82787b", mark: [] },
              false,
            );
            g.restore();
          } else drawCamelThumb(g, c, a, b, 0.86);
        });
      }
    } else if (this.page === 3) {
      [5, 3, 2, 2].forEach((v, i) =>
        drawTicketThumb(
          g,
          "red",
          v,
          mid + (i - 1.5) * 69,
          y + 162,
          96,
          (i - 1.5) * 0.045,
          label,
        ),
      );
    } else {
      rewardBoard(
        g,
        mid,
        y + 98,
        this.choice,
        (v) => {
          this.choice = v;
        },
        label,
        hit,
        fibre,
      );
    }
    if (this.page !== 4) {
      label(p.feedback[this.choice], mid, y + 237, 15, "#215847", true);
      const step = 310 / p.buttons.length;
      p.buttons.forEach((b, i) =>
        pill(
          b,
          mid - 155 + step * i + 3,
          y + 255,
          step - 6,
          () => {
            this.choice = this.choice === i + 1 ? 0 : i + 1;
          },
          this.choice === i + 1,
        ),
      );
    }
    pill("关闭", x + 23, y + 320, 94, () => close(false));
    if (online) label(online, x + 131, y + 341, 15, rust);
    if (this.page)
      pill("上一页", x + 467, y + 320, 108, () => this.select(this.page - 1));
    const last = this.page === pages.length - 1;
    pill(
      last ? "读完了" : "下一页",
      x + 587,
      y + 320,
      124,
      () => (last ? close(true) : this.select(this.page + 1)),
      true,
    );
    g.restore();
  }
}
