/*
 * The social preview image, as a satori tree: the site's light colours, with the
 * cat sitting on a line. Colours match src/styles/theme.css (satori can't read
 * CSS variables).
 */
const ink = "#26302a";
const pine = "#24634a";
const quiet = "#526058";
const spark = "#a84a17";

const CAT = [" /\\_/\\", "( o.o )__", " (_ _)__)~"];

const box = (style: object, children: unknown) => ({
  key: null,
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

export function previewCard(card: {
  title: string;
  text?: string;
  footer: string;
}) {
  return box(
    {
      width: "100%",
      height: "100%",
      boxSizing: "border-box",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: "72px 80px 56px",
      background: "#e4ede6",
      color: ink,
      fontFamily: "Google Sans Code",
    },
    [
      box({ flexDirection: "column", maxHeight: 330, overflow: "hidden" }, [
        box(
          {
            fontSize:
              card.title.length > 100 ? 44 : card.title.length > 60 ? 56 : 64,
            fontWeight: 700,
            lineHeight: 1.25,
            letterSpacing: "-0.02em",
            color: pine,
          },
          card.title
        ),
        card.text
          ? box({ marginTop: 28, fontSize: 30, lineHeight: 1.5 }, card.text)
          : null,
      ]),
      box({ flexDirection: "column" }, [
        box(
          {
            flexDirection: "column",
            alignSelf: "flex-end",
            fontSize: 30,
            lineHeight: 1.05,
            color: spark,
          },
          CAT.map(row => box({ whiteSpace: "pre" }, row))
        ),
        box({ height: 2, width: "100%", background: "#b9cbbe" }, null),
        box({ marginTop: 22, fontSize: 28, color: quiet }, card.footer),
      ]),
    ]
  );
}
