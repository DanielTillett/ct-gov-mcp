globalThis.fetch = async url => {
  if (String(url).includes('/suggest')) throw new Error('Provider offline');
  return Response.json(process.env.EMPTY ? { studies: [] } : { unrelated: true });
};
