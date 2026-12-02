/** Images category (#7600a8, under Advanced). */
import type { CategoryId } from "../../contracts";
import { type CatalogBlockSpec, customField, def, input, num, reporterJson, statementJson, variable } from "./helpers";

const C: CategoryId = "images";

const IMAGE = () => input("IMAGE", "Image");

export const IMAGES_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "images_show_image",
    category: C,
    json: statementJson("show image %1 at offset %2", [IMAGE(), input("OFFSET", "Number")]),
    shadows: { IMAGE: variable("myImage"), OFFSET: num(0) },
    ts: "$IMAGE.showImage($OFFSET)",
    py: "$IMAGE.show_image($OFFSET)",
    description: "Shows a frame of the image, starting at the given horizontal offset.",
    snippet: "myImage showImage offset",
    code: "myImage.showImage(0)",
  }),
  def({
    type: "images_scroll_image",
    category: C,
    json: statementJson("scroll image %1 with offset %2 and interval (ms) %3", [
      IMAGE(),
      input("FRAMEOFFSET", "Number"),
      input("INTERVAL", "Number"),
    ]),
    shadows: { IMAGE: variable("myImage"), FRAMEOFFSET: num(1), INTERVAL: num(200) },
    ts: "$IMAGE.scrollImage($FRAMEOFFSET, $INTERVAL)",
    py: "$IMAGE.scroll_image($FRAMEOFFSET, $INTERVAL)",
    description: "Scrolls an image.",
    snippet: "myImage scrollImage frameOffset interval",
    code: "myImage.scrollImage(1, 200)",
  }),
  /*
   * custom: 5x5 template literal, rows on their own lines, indented one level deeper:
   *   TS: images.createImage(`\n    . . . . .\n    ... (5 rows)\n    `)
   *   Py: images.create_image("""\n    . . . . .\n    ... (5 rows)\n    """)
   */
  def({
    type: "images_create_image",
    category: C,
    json: {
      message0: "create image",
      message1: "%1",
      args1: [customField("field_leds", "LEDS", ".".repeat(25))],
      output: "Image",
    },
    ts: "custom",
    py: "custom",
    description: "Creates an image that fits on the LED screen.",
    snippet: "create image",
    code: "images.createImage(`\n    . . . . .\n    . . . . .\n    . . . . .\n    . . . . .\n    . . . . .\n    `)",
  }),
  /*
   * custom: as create image with 10 cells per row (LEDS holds 50 chars, row-major, 10 per row):
   *   TS: images.createBigImage(`\n    . . . . . . . . . .\n    ... (5 rows)\n    `)
   *   Py: images.create_big_image("""\n    . . . . . . . . . .\n    ... (5 rows)\n    """)
   */
  def({
    type: "images_create_big_image",
    category: C,
    json: {
      message0: "create big image",
      message1: "%1",
      args1: [customField("field_leds_big", "LEDS", ".".repeat(50))],
      output: "Image",
    },
    ts: "custom",
    py: "custom",
    description: "Creates an image with 2 frames.",
    snippet: "create big image",
    code:
      "images.createBigImage(`\n" +
      "    . . . . . . . . . .\n".repeat(5) +
      "    `)",
  }),
  def({
    type: "images_arrow_number",
    category: C,
    json: reporterJson("%1", [customField("field_arrow", "ARROW", "ArrowNames.North")], "Number"),
    ts: "images.arrowNumber($ARROW)",
    py: "images.arrow_number($ARROW)",
    description: "Returns the number of the arrow (0 for North, then clockwise to 7 for North West).",
    snippet: "arrow number arrow",
  }),
  def({
    type: "images_icon_image",
    category: C,
    json: reporterJson("icon image %1", [customField("field_icon", "ICON", "IconNames.Heart")], "Image"),
    ts: "images.iconImage($ICON)",
    py: "images.icon_image($ICON)",
    description: "Creates an image of the selected icon.",
    snippet: "icon image icon",
  }),
  def({
    type: "images_arrow_image",
    category: C,
    json: reporterJson("arrow image %1", [customField("field_arrow", "ARROW", "ArrowNames.North")], "Image"),
    ts: "images.arrowImage($ARROW)",
    py: "images.arrow_image($ARROW)",
    description: "Creates an image of the selected arrow.",
    snippet: "arrow image arrow",
  }),
];
