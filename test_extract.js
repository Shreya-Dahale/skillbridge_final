const http = require('http');

async function testExtraction() {
  const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
  const body = [
    '--' + boundary,
    'Content-Disposition: form-data; name="resume"; filename="sample_resume.pdf"',
    'Content-Type: application/pdf',
    '',
    '%PDF-1.4 Java Spring Boot REST Developer Resume with PostgreSQL projects',
    '--' + boundary + '--',
    ''
  ].join('\r\n');

  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/candidates/resume/extract',
    method: 'POST',
    headers: {
      'Content-Type': 'multipart/form-data; boundary=' + boundary,
      'Content-Length': Buffer.byteLength(body)
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (c) => data += c);
    res.on('end', () => {
      console.log('STATUS:', res.statusCode);
      try {
        const json = JSON.parse(data);
        console.log('SUCCESS:', json.success);
        console.log('PASSPORT STATUS:', json.passport?.passport_status);
        console.log('TECH SUGGESTIONS COUNT:', json.suggestedTechnologies?.length);
        console.log('FIRST SUGGESTION:', json.suggestedTechnologies?.[0]?.technology);
        console.log('EXTRACTED SKILLS COUNT:', json.extractedData?.skills?.length);
      } catch (e) {
        console.log('RAW RESPONSE:', data.slice(0, 300));
      }
    });
  });

  req.on('error', (e) => console.error('REQUEST ERROR:', e.code, e.message, e.stack));
  req.write(body);
  req.end();
}

testExtraction();
