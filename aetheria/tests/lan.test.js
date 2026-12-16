import test from 'node:test';
import assert from 'node:assert/strict';
import { lanUrls } from '../lib/lan.mjs';
test('LAN links include private IPv4 addresses and exclude loopback, IPv6 and public IPs',()=>{
 const make=(address,extra={})=>({address,family:'IPv4',internal:false,...extra});
 assert.deepEqual(lanUrls(4180,{wifi:[make('192.168.1.20'),make('192.168.1.20')],eth:[make('10.0.1.2'),make('172.16.0.5'),make('172.31.2.4')],skip:[make('127.0.0.1',{internal:true}),make('fe80::123',{family:'IPv6'}),make('8.8.8.8'),make('172.32.0.1')]}),['http://192.168.1.20:4180','http://10.0.1.2:4180','http://172.16.0.5:4180','http://172.31.2.4:4180']);
});
