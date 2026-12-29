import { $isLinkNode, LinkNode } from "@lexical/link";
import { $isAtNodeEnd } from "@lexical/selection";
import { RangeSelection } from "lexical";

export function $getSelectedNode(selection: RangeSelection) {
  const { anchor, focus } = selection;
  const anchorNode = anchor.getNode();
  const focusNode = focus.getNode();
  if (anchorNode === focusNode) {
    return anchorNode;
  }
  if (selection.isBackward()) {
    return $isAtNodeEnd(focus) ? anchorNode : focusNode;
  }
  return $isAtNodeEnd(anchor) ? focusNode : anchorNode;
}

export function $getSelectedLink(selection: RangeSelection): LinkNode | null {
  const node = $getSelectedNode(selection);
  if ($isLinkNode(node)) {
    return node;
  }
  const parent = node.getParent();
  return $isLinkNode(parent) ? parent : null;
}
