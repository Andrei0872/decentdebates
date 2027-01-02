const POOL_MESSAGE =
  "Use pool.query() for one statement or withTransaction() from @decentdebates/db for several: both always return the connection.";

const POOL_CONNECT = [
  {
    selector:
      "CallExpression[callee.property.name='connect'][callee.object.property.name=/pool$/i]",
    message: POOL_MESSAGE,
  },
  {
    selector:
      "CallExpression[callee.property.name='connect'][callee.object.name=/pool$/i]",
    message: POOL_MESSAGE,
  },
];

const SPREAD_MESSAGE =
  "Spreading the accumulator copies it on every iteration, which is O(n^2). Push to it, or use map, flatMap or toArray().";

const ACCUMULATING_SPREAD = ["ArrayExpression", "ObjectExpression"].flatMap(
  (literal) =>
    [
      "CallExpression[callee.name=/^(reduce|scan)$/]",
      "CallExpression[callee.property.name=/^(reduce|reduceRight)$/]",
    ].flatMap((call) => [
      {
        selector: `${call} > ArrowFunctionExpression > ${literal}.body > SpreadElement:first-child > Identifier[name=/^(acc|accumulator|prev|previous|result)$/]`,
        message: SPREAD_MESSAGE,
      },
      {
        selector: `${call} > ArrowFunctionExpression > BlockStatement ReturnStatement > ${literal} > SpreadElement:first-child > Identifier[name=/^(acc|accumulator|prev|previous|result)$/]`,
        message: SPREAD_MESSAGE,
      },
    ]),
);

export function restrictSyntax({ poolConnectAllowedIn = [] } = {}) {
  return [
    {
      rules: {
        "no-restricted-syntax": [
          "error",
          ...ACCUMULATING_SPREAD,
          ...POOL_CONNECT,
        ],
      },
    },
    ...(poolConnectAllowedIn.length
      ? [
          {
            files: poolConnectAllowedIn,
            rules: {
              "no-restricted-syntax": ["error", ...ACCUMULATING_SPREAD],
            },
          },
        ]
      : []),
  ];
}
