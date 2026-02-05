import { styleTags, tags as t } from '@lezer/highlight';

export const highlighting = styleTags({
  Variable: t.variableName,
  True: t.bool,
  False: t.bool,
  'notOp andOp orOp impliesOp iffOp': t.logicOperator,
  '( )': t.paren
});
