import { mkdir, readFile, writeFile } from 'node:fs/promises';
import solc from 'solc';
import { keccak256 } from 'viem';

const source = 'Treaty.sol';
const input = {
  language: 'Solidity',
  sources: { [source]: { content: await readFile(new URL('../contracts/' + source, import.meta.url), 'utf8') } },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    viaIR: true,
    evmVersion: 'cancun',
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] } },
  },
};
const output = JSON.parse(solc.compile(JSON.stringify(input)));
for (const diagnostic of output.errors ?? []) console.error(diagnostic.formattedMessage);
if (output.errors?.some(({ severity }) => severity === 'error')) process.exit(1);
const { abi, evm } = output.contracts[source].Treaty;
await mkdir(new URL('../artifacts/', import.meta.url), { recursive: true });
const runtime = '0x' + evm.deployedBytecode.object;
await writeFile(new URL('../artifacts/Treaty.json', import.meta.url), JSON.stringify({
  abi, bytecode: '0x' + evm.bytecode.object, runtime,
}, null, 2));
// What the web app needs, and nothing more: the ABI, and the hash of the deployed code it checks
// the Diana contract against (instead of the 42 KB code itself, and the deployment bytecode).
await writeFile(new URL('../artifacts/Treaty.web.json', import.meta.url), JSON.stringify({
  abi, runtimeHash: keccak256(runtime),
}));
